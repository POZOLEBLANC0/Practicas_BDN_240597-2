// Trazabilidad automatica centralizada (Indicadores 46, 49).
// Toda query/mutation pasa por conAuditoria: registra exito, error o denegacion.
const { getDb } = require("./db");
const { normalizarRol } = require("./roles");

// El schema de col_logs acepta object/array/null en datos_anteriores y datos_posteriores.
function auditable(valor) {
  if (valor === null || valor === undefined) return null;
  if (Array.isArray(valor)) return { total: valor.length, primeros: valor.slice(0, 3) };
  if (typeof valor === "object") return valor;
  return { valor: String(valor) };
}

function normalizarOperacion(op) {
  const v = String(op || "READ").toUpperCase();
  if (["CREATE", "READ", "UPDATE", "DELETE", "AUTH_DENIED"].includes(v)) return v;
  return "READ";
}

async function registrar(ctx, entrada) {
  const estado = entrada.estado || "exitoso";
  const operacion = normalizarOperacion(entrada.operacion);
  const registro = {
    fecha_hora: new Date(),
    operacion,
    usuario: String(ctx.user || "anonimo"),
    rol: normalizarRol(ctx.role),
    ip: String(ctx.ip || "0.0.0.0"),
    coleccion: String(entrada.coleccion || "graphql"),
    documento_id: String(entrada.documento_id || "-"),
    descripcion: String(entrada.descripcion || "").substring(0, 490),
    estado,
    datos_anteriores: auditable(entrada.datos_anteriores),
    datos_posteriores: auditable(entrada.datos_posteriores),
    correlation_id: ctx.requestId ? String(ctx.requestId).substring(0, 80) : null,
    request_id: ctx.requestId ? String(ctx.requestId).substring(0, 80) : null,
    actor_id: ctx.actorId ?? null,
    actor_role: normalizarRol(ctx.role),
    outcome: estado === "exitoso" ? "success" : (estado === "denegado" ? "denied" : "error"),
    http_status: entrada.http_status ?? null,
    source: "graphql",
    duration_ms: entrada.duration_ms ?? null
  };
  try {
    await getDb().collection("col_logs").insertOne(registro);
  } catch (err) {
    // La auditoria nunca debe romper la respuesta, pero se reporta en consola.
    console.error("[audit] No se pudo registrar:",
      err.errInfo ? JSON.stringify(err.errInfo.details || err.errInfo) : err.message);
  }
  return registro;
}

async function conAuditoria(ctx, params, ejecutar) {
  const { operacion, coleccion, documento_id, descripcion, recurso } = params;
  const rol = normalizarRol(ctx.role);
  const permitido = require("./roles").autorizado(rol, operacion, recurso || coleccion);

  if (!permitido) {
    const mensaje = `Acceso DENEGADO: rol '${rol}' no tiene privilegio ${operacion} sobre '${recurso || coleccion}'`;
    await registrar(ctx, {
      operacion: operacion === "READ" ? "AUTH_DENIED" : operacion,
      coleccion: recurso || coleccion,
      documento_id: documento_id || "-",
      descripcion: mensaje,
      estado: "denegado"
    });
    const err = new Error(mensaje);
    err.extensions = { code: "FORBIDDEN", audit: "AUTH_DENIED" };
    throw err;
  }

  try {
    const datos_anteriores = params.datos_anteriores || null;
    const resultado = await ejecutar();
    await registrar(ctx, {
      operacion, coleccion, documento_id,
      descripcion: `${descripcion} [autorizado: ${rol}]`,
      estado: "exitoso",
      datos_anteriores,
      datos_posteriores: params.datos_posteriores !== undefined
        ? params.datos_posteriores
        : (resultado && typeof resultado === "object" ? resultado : null)
    });
    return resultado;
  } catch (err) {
    await registrar(ctx, {
      operacion, coleccion, documento_id,
      descripcion: `ERROR: ${err.message}`,
      estado: "error",
      datos_anteriores: params.datos_anteriores || null
    });
    throw err;
  }
}

module.exports = { registrar, conAuditoria };
