module.exports = {
  "openapi": "3.0.3",
  "info": {
    "title": "UTXJ E-Commerce Hybrid API",
    "version": "1.0.0",
    "description": "API REST híbrida SQL (PostgreSQL) + NoSQL (MongoDB) con auditoría correlacionada por request_id."
  },
  "servers": [
    {
      "url": "/"
    }
  ],
  "components": {
    "securitySchemes": {
      "bearerAuth": {
        "type": "http",
        "scheme": "bearer",
        "bearerFormat": "JWT"
      }
    }
  },
  "security": [
    {
      "bearerAuth": []
    }
  ],
  "paths": {
    "/health": {
      "get": {
        "summary": "Health",
        "security": [],
        "responses": {
          "200": {
            "description": "OK"
          },
          "503": {
            "description": "Degraded"
          }
        }
      }
    },
    "/api/v1/auth/login": {
      "post": {
        "summary": "Login",
        "security": [],
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "type": "object",
                "properties": {
                  "email": {
                    "type": "string"
                  },
                  "nick": {
                    "type": "string"
                  },
                  "password": {
                    "type": "string"
                  }
                },
                "required": [
                  "password"
                ]
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "JWT"
          },
          "401": {
            "description": "Credenciales inválidas"
          }
        }
      }
    },
    "/api/v1/auth/register": {
      "post": {
        "summary": "Registro (buyer/common)",
        "security": [],
        "responses": {
          "201": {
            "description": "Creado"
          },
          "409": {
            "description": "Conflicto"
          }
        }
      }
    },
    "/api/v1/auth/me": {
      "get": {
        "summary": "Perfil autenticado",
        "responses": {
          "200": {
            "description": "OK"
          },
          "401": {
            "description": "No auth"
          }
        }
      }
    },
    "/api/v1/users": {
      "get": {
        "summary": "Listar usuarios"
      },
      "post": {
        "summary": "Crear usuario"
      }
    },
    "/api/v1/users/{id}": {
      "get": {
        "summary": "Obtener usuario"
      },
      "patch": {
        "summary": "Actualizar usuario"
      },
      "delete": {
        "summary": "Eliminar usuario"
      }
    },
    "/api/v1/products": {
      "get": {
        "summary": "Listar productos (filtros categoria/precio/vendedor/q)",
        "security": []
      },
      "post": {
        "summary": "Crear producto"
      }
    },
    "/api/v1/products/{id}": {
      "get": {
        "summary": "Obtener producto",
        "security": []
      },
      "patch": {
        "summary": "Actualizar producto"
      },
      "delete": {
        "summary": "Eliminar producto"
      }
    },
    "/api/v1/categories": {
      "get": {
        "summary": "Listar categorías",
        "security": []
      },
      "post": {
        "summary": "Crear categoría"
      }
    },
    "/api/v1/categories/{id}": {
      "get": {
        "summary": "Obtener categoría",
        "security": []
      },
      "patch": {
        "summary": "Actualizar"
      },
      "delete": {
        "summary": "Eliminar"
      }
    },
    "/api/v1/carts": {
      "get": {
        "summary": "Listar carritos"
      },
      "post": {
        "summary": "Crear carrito"
      }
    },
    "/api/v1/carts/{id}": {
      "get": {
        "summary": "Detalle carrito"
      },
      "patch": {
        "summary": "Actualizar"
      },
      "delete": {
        "summary": "Eliminar"
      }
    },
    "/api/v1/carts/{id}/items": {
      "get": {
        "summary": "Items del carrito"
      },
      "post": {
        "summary": "Agregar item"
      }
    },
    "/api/v1/carts/{id}/items/{productId}": {
      "patch": {
        "summary": "Actualizar item"
      },
      "delete": {
        "summary": "Eliminar item (query provider_ID)"
      }
    },
    "/api/v1/orders": {
      "get": {
        "summary": "Listar pedidos"
      },
      "post": {
        "summary": "Crear pedido + items (híbrido SQL+Mongo tracking)"
      }
    },
    "/api/v1/orders/{id}": {
      "get": {
        "summary": "Detalle pedido"
      }
    },
    "/api/v1/orders/{id}/status": {
      "patch": {
        "summary": "Cambiar estado de pedido"
      }
    },
    "/api/v1/payments": {
      "get": {
        "summary": "Listar pagos"
      },
      "post": {
        "summary": "Crear pago"
      }
    },
    "/api/v1/payments/{id}": {
      "get": {
        "summary": "Detalle pago"
      },
      "patch": {
        "summary": "Actualizar"
      },
      "delete": {
        "summary": "Eliminar"
      }
    },
    "/api/v1/payment-methods": {
      "get": {
        "summary": "Listar métodos de pago"
      },
      "post": {
        "summary": "Crear"
      }
    },
    "/api/v1/payment-methods/{id}": {
      "get": {
        "summary": "Detalle"
      },
      "patch": {
        "summary": "Actualizar"
      },
      "delete": {
        "summary": "Eliminar"
      }
    },
    "/api/v1/shipments": {
      "get": {
        "summary": "Listar envíos"
      },
      "post": {
        "summary": "Crear envío"
      }
    },
    "/api/v1/shipments/{id}": {
      "get": {
        "summary": "Detalle"
      },
      "patch": {
        "summary": "Actualizar"
      },
      "delete": {
        "summary": "Eliminar"
      }
    },
    "/api/v1/cancellations": {
      "get": {
        "summary": "Listar cancelaciones"
      },
      "post": {
        "summary": "Crear"
      }
    },
    "/api/v1/cancellations/{id}": {
      "get": {
        "summary": "Detalle"
      },
      "patch": {
        "summary": "Actualizar"
      },
      "delete": {
        "summary": "Eliminar"
      }
    },
    "/api/v1/catalog": {
      "get": {
        "summary": "Lista recursos (25 tablas)",
        "security": []
      }
    },
    "/api/v1/catalog/{table}": {
      "get": {
        "summary": "Listar registros de tabla (cobertura 25)"
      },
      "post": {
        "summary": "Insertar registro"
      }
    },
    "/api/v1/catalog/{table}/{id}": {
      "get": {
        "summary": "Obtener registro"
      },
      "patch": {
        "summary": "Actualizar"
      },
      "delete": {
        "summary": "Eliminar"
      }
    },
    "/api/v1/users/{uid}/addresses": {
      "get": {
        "summary": "Listar direcciones (Mongo)"
      },
      "post": {
        "summary": "Crear dirección (valida FK usuario en SQL)"
      }
    },
    "/api/v1/users/{uid}/addresses/{id}": {
      "get": {
        "summary": "Detalle"
      },
      "patch": {
        "summary": "Actualizar"
      },
      "delete": {
        "summary": "Eliminar"
      }
    },
    "/api/v1/products/{pid}/reviews": {
      "get": {
        "summary": "Listar reseñas",
        "security": []
      },
      "post": {
        "summary": "Crear reseña (valida FK SQL)"
      }
    },
    "/api/v1/products/{pid}/reviews/{id}": {
      "get": {
        "summary": "Detalle",
        "security": []
      },
      "patch": {
        "summary": "Actualizar"
      },
      "delete": {
        "summary": "Eliminar"
      }
    },
    "/api/v1/orders/{oid}/tracking": {
      "get": {
        "summary": "Tracking por pedido"
      },
      "post": {
        "summary": "Crear tracking"
      }
    },
    "/api/v1/orders/{oid}/tracking/{id}": {
      "patch": {
        "summary": "Actualizar / agregar evento historial"
      },
      "delete": {
        "summary": "Eliminar (admin/superadmin)"
      }
    },
    "/api/v1/users/{id}/profile": {
      "get": {
        "summary": "Perfil híbrido (SQL+Mongo)"
      }
    },
    "/api/v1/products/{id}/detail": {
      "get": {
        "summary": "Detalle híbrido producto + reviews/avg",
        "security": []
      }
    },
    "/api/v1/orders/{id}/detail": {
      "get": {
        "summary": "Detalle híbrido pedido+items+tracking"
      }
    },
    "/api/v1/simulation/users": {
      "post": {
        "summary": "Simular usuarios (superadmin)"
      }
    },
    "/api/v1/simulation/products": {
      "post": {
        "summary": "Simular productos"
      }
    },
    "/api/v1/simulation/orders": {
      "post": {
        "summary": "Simular pedidos"
      }
    },
    "/api/v1/simulation/addresses": {
      "post": {
        "summary": "Simular domicilios (Mongo)"
      }
    },
    "/api/v1/simulation/reviews": {
      "post": {
        "summary": "Simular reseñas (Mongo)"
      }
    },
    "/api/v1/simulation/shipment-tracking": {
      "post": {
        "summary": "Simular tracking (Mongo)"
      }
    },
    "/api/v1/simulation/full": {
      "post": {
        "summary": "Simulación full (202 jobId)"
      }
    },
    "/api/v1/simulation/jobs/{id}": {
      "get": {
        "summary": "Estado de job"
      }
    },
    "/api/v1/simulation/statistics": {
      "get": {
        "summary": "Estadísticas simulación"
      }
    },
    "/api/v1/logs/sql": {
      "get": {
        "summary": "Logs SQL"
      }
    },
    "/api/v1/logs/nosql": {
      "get": {
        "summary": "Logs NoSQL"
      }
    },
    "/api/v1/logs": {
      "get": {
        "summary": "Logs híbridos"
      }
    },
    "/api/v1/logs/requests/{requestId}": {
      "get": {
        "summary": "Correlación por requestId"
      }
    },
    "/api/v1/logs/statistics": {
      "get": {
        "summary": "Estadísticas de logs"
      }
    }
  }
};
