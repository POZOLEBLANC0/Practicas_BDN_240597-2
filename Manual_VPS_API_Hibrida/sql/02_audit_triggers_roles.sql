-- =============================================================
-- 02_audit_triggers_roles.sql
-- Práctica Unidad 3: API Híbrida SQL-NoSQL (E-Commerce UTXJ)
-- - Extiende tb_logs para auditoría correlacionada SQL/NoSQL
-- - Triggers AFTER INSERT/UPDATE/DELETE en tablas clave
-- - Roles de BD (mapeo desde Practica_04/scripts/remote_users_privileges_creation.sql)
-- Ejecutar después de 01_schema_migrated_pg.sql sobre db_40080 (PostgreSQL 15)
-- =============================================================

BEGIN;

-- -------------------------------------------------------------
-- 1) Extender tb_logs para correlación SQL / NoSQL
-- -------------------------------------------------------------
ALTER TABLE public.tb_logs
  ADD COLUMN IF NOT EXISTS request_id   VARCHAR(80),
  ADD COLUMN IF NOT EXISTS actor_id     INT,
  ADD COLUMN IF NOT EXISTS actor_role   VARCHAR(30),
  ADD COLUMN IF NOT EXISTS record_id    VARCHAR(80),
  ADD COLUMN IF NOT EXISTS ip           VARCHAR(45),
  ADD COLUMN IF NOT EXISTS endpoint     VARCHAR(150),
  ADD COLUMN IF NOT EXISTS http_status  INT,
  ADD COLUMN IF NOT EXISTS before_data  JSONB,
  ADD COLUMN IF NOT EXISTS after_data   JSONB,
  ADD COLUMN IF NOT EXISTS outcome      VARCHAR(20),
  ADD COLUMN IF NOT EXISTS source       VARCHAR(30);

COMMENT ON COLUMN public.tb_logs.request_id  IS 'Correlation ID compartido entre API SQL, GraphQL y MongoDB';
COMMENT ON COLUMN public.tb_logs.actor_id    IS 'ID del usuario autenticado (JWT/app context)';
COMMENT ON COLUMN public.tb_logs.actor_role  IS 'Rol del actor (buyer/seller/admin/etc.)';
COMMENT ON COLUMN public.tb_logs.record_id   IS 'ID del registro afectado';
COMMENT ON COLUMN public.tb_logs.before_data IS 'Estado anterior (UPDATE/DELETE)';
COMMENT ON COLUMN public.tb_logs.after_data  IS 'Estado nuevo (INSERT/UPDATE)';
COMMENT ON COLUMN public.tb_logs.outcome     IS 'success/error';
COMMENT ON COLUMN public.tb_logs.source      IS 'Origen: trigger/api/graphql/mongo';

-- -------------------------------------------------------------
-- 2) Función genérica de auditoría
--    Lee contexto de sesión: app.request_id, app.actor_id, app.actor_role
--    (seteados por la API con SET LOCAL / set_config)
-- -------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.fn_audit_row_change()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  v_request_id  text;
  v_actor_id    int;
  v_actor_role  text;
  v_record_id   text;
  v_before      jsonb;
  v_after       jsonb;
  v_op          varchar(10);
  v_desc        text;
BEGIN
  -- Contexto inyectado por la API (transacción actual)
  v_request_id := current_setting('app.request_id', true);
  v_actor_role := current_setting('app.actor_role', true);
  BEGIN
    v_actor_id := NULLIF(current_setting('app.actor_id', true), '')::int;
  EXCEPTION WHEN others THEN
    v_actor_id := NULL;
  END;

  IF TG_OP = 'INSERT' THEN
    v_op := 'Create';
    v_after := to_jsonb(NEW);
    v_before := NULL;
    v_record_id := COALESCE(v_after->>'ID', v_after->>'id', v_after->>'person_ID');
    v_desc := 'INSERT en ' || TG_TABLE_NAME || ' (trigger)';
  ELSIF TG_OP = 'UPDATE' THEN
    v_op := 'Update';
    v_before := to_jsonb(OLD);
    v_after := to_jsonb(NEW);
    v_record_id := COALESCE(v_after->>'ID', v_after->>'id', v_after->>'person_ID');
    v_desc := 'UPDATE en ' || TG_TABLE_NAME || ' (trigger)';
  ELSIF TG_OP = 'DELETE' THEN
    v_op := 'Delete';
    v_before := to_jsonb(OLD);
    v_after := NULL;
    v_record_id := COALESCE(v_before->>'ID', v_before->>'id', v_before->>'person_ID');
    v_desc := 'DELETE en ' || TG_TABLE_NAME || ' (trigger)';
  END IF;

  INSERT INTO public.tb_logs (
    table_name, table_operation, db_user, operation_date, table_description,
    operation_status, request_id, actor_id, actor_role, record_id,
    before_data, after_data, outcome, source
  ) VALUES (
    TG_TABLE_NAME,
    v_op,
    current_user,
    NOW(),
    v_desc,
    TRUE,
    v_request_id,
    v_actor_id,
    v_actor_role,
    v_record_id,
    v_before,
    v_after,
    'success',
    'pg_trigger'
  );

  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  END IF;
  RETURN NEW;
END;
$$;

-- -------------------------------------------------------------
-- 3) Triggers AFTER INSERT/UPDATE/DELETE en tablas clave
--    (sin trigger sobre tb_logs para evitar recursión)
-- -------------------------------------------------------------
DROP TRIGGER IF EXISTS trg_audit_tb_users ON public.tb_users;
CREATE TRIGGER trg_audit_tb_users
AFTER INSERT OR UPDATE OR DELETE ON public.tb_users
FOR EACH ROW EXECUTE FUNCTION public.fn_audit_row_change();

DROP TRIGGER IF EXISTS trg_audit_tb_products ON public.tb_products;
CREATE TRIGGER trg_audit_tb_products
AFTER INSERT OR UPDATE OR DELETE ON public.tb_products
FOR EACH ROW EXECUTE FUNCTION public.fn_audit_row_change();

DROP TRIGGER IF EXISTS trg_audit_tb_buyer_orders ON public.tb_buyer_orders;
CREATE TRIGGER trg_audit_tb_buyer_orders
AFTER INSERT OR UPDATE OR DELETE ON public.tb_buyer_orders
FOR EACH ROW EXECUTE FUNCTION public.fn_audit_row_change();

DROP TRIGGER IF EXISTS trg_audit_tbd_order_items ON public.tbd_order_items;
CREATE TRIGGER trg_audit_tbd_order_items
AFTER INSERT OR UPDATE OR DELETE ON public.tbd_order_items
FOR EACH ROW EXECUTE FUNCTION public.fn_audit_row_change();

DROP TRIGGER IF EXISTS trg_audit_tb_payments ON public.tb_payments;
CREATE TRIGGER trg_audit_tb_payments
AFTER INSERT OR UPDATE OR DELETE ON public.tb_payments
FOR EACH ROW EXECUTE FUNCTION public.fn_audit_row_change();

-- -------------------------------------------------------------
-- 4) Roles de BD (mapeo PostgreSQL de remote_users_privileges_creation.sql)
--    7 roles e-commerce + rol app_web_case1 + owner jhony40080 preservado
--    NOTA: ajustar contraseñas antes de ejecutar en producción.
-- -------------------------------------------------------------
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'superadmin') THEN CREATE ROLE superadmin NOLOGIN; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'admin') THEN CREATE ROLE admin NOLOGIN; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'seller') THEN CREATE ROLE seller NOLOGIN; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'buyer') THEN CREATE ROLE buyer NOLOGIN; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'support') THEN CREATE ROLE support NOLOGIN; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'common') THEN CREATE ROLE common NOLOGIN; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'user_not_registered') THEN CREATE ROLE user_not_registered NOLOGIN; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'app_web_case1') THEN CREATE ROLE app_web_case1 NOLOGIN; END IF;
END $$;

-- Superadmin
GRANT ALL PRIVILEGES ON DATABASE db_40080 TO superadmin;
GRANT ALL PRIVILEGES ON SCHEMA public TO superadmin;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO superadmin;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO superadmin;

-- Admin
GRANT ALL PRIVILEGES ON SCHEMA public TO admin;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO admin;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO admin;

-- Support
GRANT SELECT, UPDATE, INSERT ON public.tb_users TO support;
GRANT SELECT, UPDATE, INSERT ON public.tb_products TO support;

-- Seller
GRANT SELECT, INSERT, UPDATE ON public.tb_products TO seller;

-- Registro básico compartido
GRANT INSERT ON public.tb_users TO user_not_registered;
GRANT INSERT ON public.tb_people TO user_not_registered;

-- Caso 1: permisos de compra (app web)
GRANT SELECT, INSERT, UPDATE ON public.tb_users TO app_web_case1;
GRANT SELECT, INSERT ON public.tb_people TO app_web_case1;
GRANT SELECT, INSERT, UPDATE ON public.tbc_payment_methods_types TO app_web_case1;
GRANT SELECT, UPDATE ON public.tb_products TO app_web_case1;
GRANT SELECT ON public.tbd_products_users_providers TO app_web_case1;
GRANT SELECT, INSERT, UPDATE ON public.tb_carts TO app_web_case1;
GRANT SELECT, INSERT ON public.tbd_carts_items TO app_web_case1;
GRANT SELECT, INSERT, UPDATE ON public.tb_buyer_orders TO app_web_case1;
GRANT SELECT, INSERT ON public.tbd_order_items TO app_web_case1;
GRANT SELECT, INSERT ON public.tb_user_addresses TO app_web_case1;
GRANT SELECT, INSERT ON public.tbd_address_components TO app_web_case1;
GRANT SELECT, INSERT, UPDATE ON public.tbd_user_payment_methods TO app_web_case1;
GRANT SELECT, INSERT ON public.tb_payments TO app_web_case1;
GRANT SELECT, INSERT ON public.tb_payment_transaction TO app_web_case1;
GRANT SELECT, INSERT ON public.tb_shipments TO app_web_case1;

-- Usuarios de aplicación (equivalentes a app_web/app_mobile de MySQL)
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'app_web') THEN
    CREATE ROLE app_web LOGIN PASSWORD 'CHANGE_ME_APP_WEB';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'app_mobile') THEN
    CREATE ROLE app_mobile LOGIN PASSWORD 'CHANGE_ME_APP_MOBILE';
  END IF;
END $$;

GRANT user_not_registered TO app_web;
GRANT app_web_case1 TO app_web;
GRANT user_not_registered TO app_mobile;

-- Privilegios directos de owner jhony40080 (conservado)
GRANT ALL PRIVILEGES ON SCHEMA public TO jhony40080;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO jhony40080;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO jhony40080;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO jhony40080;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO jhony40080;

COMMIT;
