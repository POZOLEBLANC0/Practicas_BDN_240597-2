-- Guia integradora: ajustes minimos para flujo Swagger (idempotente)
ALTER TABLE tb_payments ALTER COLUMN "order_ID" DROP NOT NULL;

ALTER TABLE tb_payments ADD COLUMN IF NOT EXISTS cart_ID integer NULL;
ALTER TABLE tb_payments ADD COLUMN IF NOT EXISTS payment_status varchar(30) NULL;
ALTER TABLE tb_payments ADD COLUMN IF NOT EXISTS authorized_at timestamp NULL;
ALTER TABLE tb_payments ADD COLUMN IF NOT EXISTS authorized_by integer NULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name='tb_payment_transaction' AND column_name='transaction_status'
  ) THEN
    ALTER TABLE tb_payment_transaction ADD COLUMN transaction_status varchar(30) NULL;
  END IF;
END $$;

-- Asegurar columna role en tb_users (ya existe en runtime, por seguridad)
ALTER TABLE tb_users ADD COLUMN IF NOT EXISTS role varchar(30) DEFAULT 'common_user';
UPDATE tb_users SET role='common_user' WHERE role='common';
UPDATE tb_users SET role='user_not_registered' WHERE role='not_registered';
