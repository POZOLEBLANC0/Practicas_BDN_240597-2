USE `db_test_7b`;

-- =========================================================
-- 1. CREACIÓN / LIMPIEZA DE USUARIOS
-- =========================================================
DROP USER IF EXISTS 'marco.ramirez'@'%';
CREATE USER 'marco.ramirez'@'%' IDENTIFIED BY 'qwerty123';

DROP USER IF EXISTS 'mario.banda'@'%';
CREATE USER 'mario.banda'@'%' IDENTIFIED BY '240597';

DROP USER IF EXISTS 'aaron.ali'@'%';
CREATE USER 'aaron.ali'@'%' IDENTIFIED BY '240045';

DROP USER IF EXISTS 'alfonso.garcia'@'%';
CREATE USER 'alfonso.garcia'@'%' IDENTIFIED BY '240904';

DROP USER IF EXISTS 'jona.papu'@'%';
CREATE USER 'jona.papu'@'%' IDENTIFIED BY '240080';

-- Usuarios Middleware / Apps
CREATE USER IF NOT EXISTS 'app_web'@'%' IDENTIFIED BY 'Web123';
CREATE USER IF NOT EXISTS 'app_web'@'localhost' IDENTIFIED BY 'Web123';
CREATE USER IF NOT EXISTS 'app_mobile'@'%' IDENTIFIED BY 'Mobile890';


-- =========================================================
-- 2. CREACIÓN DE ROLES
-- =========================================================
CREATE ROLE IF NOT EXISTS 'superadmin';
CREATE ROLE IF NOT EXISTS 'admin';
CREATE ROLE IF NOT EXISTS 'seller';
CREATE ROLE IF NOT EXISTS 'buyer';
CREATE ROLE IF NOT EXISTS 'support';
CREATE ROLE IF NOT EXISTS 'common';
CREATE ROLE IF NOT EXISTS 'user_not_registered';
CREATE ROLE IF NOT EXISTS 'app_web_case1';


-- =========================================================
-- 3. ASIGNACIÓN DE PRIVILEGIOS A LOS ROLES
-- =========================================================

-- Superadmin
GRANT ALL PRIVILEGES ON *.* TO 'superadmin' WITH GRANT OPTION;

-- Admin
GRANT ALL PRIVILEGES ON db_test_7b.* TO 'admin';

-- Support
GRANT SELECT, UPDATE, INSERT ON db_test_7b.tb_users TO 'support';
GRANT SELECT, UPDATE, INSERT ON db_test_7b.tb_products TO 'support';

-- Seller
GRANT SELECT, INSERT, UPDATE ON db_test_7b.tb_products TO 'seller';

-- Registro basico compartido: ambos clientes pueden crear cuenta y perfil.
GRANT INSERT ON db_test_7b.tb_users TO 'user_not_registered';
GRANT INSERT ON db_test_7b.tb_people TO 'user_not_registered';

-- Caso 1: permisos de compra exclusivos para AppWeb sobre tablas reales.
GRANT SELECT, INSERT, UPDATE ON db_test_7b.tb_users TO 'app_web_case1';
GRANT SELECT, INSERT ON db_test_7b.tb_people TO 'app_web_case1';
GRANT SELECT, INSERT, UPDATE ON db_test_7b.tbc_payment_methods_types TO 'app_web_case1';
GRANT SELECT, UPDATE ON db_test_7b.tb_products TO 'app_web_case1';
GRANT SELECT ON db_test_7b.tbd_products_users_providers TO 'app_web_case1';
GRANT SELECT, INSERT, UPDATE ON db_test_7b.tb_carts TO 'app_web_case1';
GRANT SELECT, INSERT ON db_test_7b.tbd_carts_items TO 'app_web_case1';
GRANT SELECT, INSERT, UPDATE ON db_test_7b.tb_buyer_orders TO 'app_web_case1';
GRANT SELECT, INSERT ON db_test_7b.tbd_order_items TO 'app_web_case1';
GRANT SELECT, INSERT ON db_test_7b.tb_user_addresses TO 'app_web_case1';
GRANT SELECT, INSERT ON db_test_7b.tbd_address_components TO 'app_web_case1';
GRANT SELECT, INSERT, UPDATE ON db_test_7b.tbd_user_payment_methods TO 'app_web_case1';
GRANT SELECT, INSERT ON db_test_7b.tb_payments TO 'app_web_case1';
GRANT SELECT, INSERT ON db_test_7b.tb_payment_transaction TO 'app_web_case1';
GRANT SELECT, INSERT ON db_test_7b.tb_shipments TO 'app_web_case1';

-- =========================================================
-- 4. PRIVILEGIOS DIRECTOS Y ASIGNACIÓN DE ROLES A USUARIOS
-- =========================================================

-- Permisos directos de superusuario a tu cuenta
GRANT ALL PRIVILEGES ON *.* TO 'mario.banda'@'%' WITH GRANT OPTION;
GRANT SELECT, UPDATE, INSERT, DELETE ON db_test_7b.* TO 'alfonso.garcia'@'%';

-- Asignar roles a las cuentas del equipo
GRANT 'admin' TO 'marco.ramirez'@'%';
GRANT 'seller' TO 'alfonso.garcia'@'%';
GRANT 'support' TO 'aaron.ali'@'%';
GRANT 'superadmin' TO 'mario.banda'@'%';
GRANT 'seller' TO 'jona.papu'@'%';

-- Asignar roles a las credenciales de conexión para las apps
GRANT 'user_not_registered' TO 'app_web'@'%';
GRANT 'app_web_case1' TO 'app_web'@'%';
GRANT 'user_not_registered' TO 'app_web'@'localhost';
GRANT 'app_web_case1' TO 'app_web'@'localhost';
GRANT SELECT, INSERT, UPDATE ON db_test_7b.tb_users TO 'app_web'@'localhost';
GRANT SELECT, INSERT ON db_test_7b.tb_people TO 'app_web'@'localhost';
GRANT SELECT, INSERT, UPDATE ON db_test_7b.tbc_payment_methods_types TO 'app_web'@'localhost';
GRANT SELECT, UPDATE ON db_test_7b.tb_products TO 'app_web'@'localhost';
GRANT SELECT ON db_test_7b.tbd_products_users_providers TO 'app_web'@'localhost';
GRANT SELECT, INSERT, UPDATE ON db_test_7b.tb_carts TO 'app_web'@'localhost';
GRANT SELECT, INSERT ON db_test_7b.tbd_carts_items TO 'app_web'@'localhost';
GRANT SELECT, INSERT, UPDATE ON db_test_7b.tb_buyer_orders TO 'app_web'@'localhost';
GRANT SELECT, INSERT ON db_test_7b.tbd_order_items TO 'app_web'@'localhost';
GRANT SELECT, INSERT ON db_test_7b.tb_user_addresses TO 'app_web'@'localhost';
GRANT SELECT, INSERT ON db_test_7b.tbd_address_components TO 'app_web'@'localhost';
GRANT SELECT, INSERT, UPDATE ON db_test_7b.tbd_user_payment_methods TO 'app_web'@'localhost';
GRANT SELECT, INSERT ON db_test_7b.tb_payments TO 'app_web'@'localhost';
GRANT SELECT, INSERT ON db_test_7b.tb_payment_transaction TO 'app_web'@'localhost';
GRANT SELECT, INSERT ON db_test_7b.tb_shipments TO 'app_web'@'localhost';
GRANT 'user_not_registered' TO 'app_mobile'@'%';


-- =========================================================
-- 5. ACTIVACIÓN DE ROLES POR DEFECTO Y APLICACIÓN DE CAMBIOS
-- =========================================================

-- Activa automáticamente todos los roles asignados al iniciar sesión
SET DEFAULT ROLE ALL TO 
    'marco.ramirez'@'%',
    'mario.banda'@'%',
    'alfonso.garcia'@'%',
    'aaron.ali'@'%',
    'jona.papu'@'%',
    'app_web'@'%',
    'app_mobile'@'%',
    'app_web'@'localhost';

FLUSH PRIVILEGES;