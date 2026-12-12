-- 04_runtime_adjustments.sql
-- Ajustes para flujo real Unidad 3 (roles de negocio + evidencias + conexión app_web/app_mobile)
ALTER TABLE public.tb_users ADD COLUMN IF NOT EXISTS role VARCHAR(30) NOT NULL DEFAULT 'common';
UPDATE public.tb_users SET role = 'common' WHERE role IS NULL;

-- Relajar constraint de fulfillment para permitir etiquetas del caso de prueba
ALTER TABLE public.tb_buyer_orders DROP CONSTRAINT IF EXISTS chk_fulfillment_status_enum;
ALTER TABLE public.tb_buyer_orders ADD CONSTRAINT chk_fulfillment_status_enum
  CHECK ("fulfillment_status" IN ('Pending','Accepted','Preparing','Sent','Delivered','Canceled','Returned','Attended','No atendida por falta de inventario'));

-- Limpieza de ruido en logs
DELETE FROM public.tb_logs WHERE endpoint = '/health' OR endpoint LIKE '/docs%';

-- Permisos para roles técnicos de conexión (Nivel 1: app_web/app_mobile)
GRANT USAGE ON SCHEMA public TO app_web, app_mobile, app_web_case1, user_not_registered;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO app_web, app_mobile, app_web_case1, user_not_registered;
GRANT USAGE, SELECT, UPDATE ON ALL SEQUENCES IN SCHEMA public TO app_web, app_mobile, app_web_case1, user_not_registered;
-- La función fn_audit_row_change() debe ser SECURITY DEFINER y registrar db_user desde current_setting('app.db_user', true)
-- (hotfix aplicado en DB; ver sql/02_audit_triggers_roles.sql actualizado).
