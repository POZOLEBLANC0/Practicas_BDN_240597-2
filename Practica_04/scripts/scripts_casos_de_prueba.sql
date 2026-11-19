USE `db_test_7b`;

-- Casos de prueba adaptados al esquema real de db_test_7b.
-- Las tablas reales no modelan roles, estados de autorización/entrega, datos de tarjeta
-- ni saldo de cupones. Se representan con status, created_by, provider_method_ref y
-- transaction_ref cuando existe un campo compatible. AppWeb/AppMobile son actores de auditoría.
-- Requiere proveedores y productos activos; agrega los tipos de pago que usa cada caso.
-- El dump real trae vacio este catalogo; se agregan los tipos requeridos por las pruebas.
INSERT IGNORE INTO tbc_payment_methods_types (code, description, status, creation_date) VALUES
('DEBIT_CARD', 'Tarjeta de debito', b'1', NOW()),
('CREDIT_CARD', 'Tarjeta de credito', b'1', NOW()),
('DIGITAL_SPIN', 'Tarjeta digital Spin', b'1', NOW()),
('SPEI', 'Transferencia SPEI', b'1', NOW()),
('GIFT_COUPON', 'Cupon de regalo', b'1', NOW());

-- CASO 1: Compra Exitosa, sin modificaciones
-- Registro de cuenta y datos personales. El esquema relaciona personas desde tb_people hacia tb_users.
INSERT INTO tb_users (email, nick, password, status, creation_date)
VALUES ('carlos.mendoza99@correo.com', 'carlos_mendoza99', 'Pass1234_simulado', b'1', NOW());
SET @c1_user_id = LAST_INSERT_ID();
INSERT INTO tb_people (user_ID, given_names, family_names, birth_date, gender, country_code, phone, status, creation_date)
VALUES (@c1_user_id, 'Carlos', 'Mendoza Ruiz', '1999-05-14', 'Hombre', 'MX', '7761002233', b'1', NOW());

SELECT pup.user_ID INTO @c1_seller_id
FROM tbd_products_users_providers pup
INNER JOIN tb_products p ON p.ID = pup.product_ID
WHERE pup.status = b'1' AND p.status = b'1' AND p.current_stock >= 5
GROUP BY pup.user_ID HAVING COUNT(DISTINCT p.ID) >= 5 LIMIT 1;
INSERT INTO tb_carts (user_ID, status, creation_date) VALUES (@c1_user_id, b'1', NOW());
SET @c1_cart_id = LAST_INSERT_ID();
INSERT INTO tbd_carts_items (cart_ID, provider_ID, product_ID, quantity, creation_date)
SELECT @c1_cart_id, pup.user_ID, p.ID, 1 + MOD(p.ID, 4), NOW()
FROM tb_products p
INNER JOIN tbd_products_users_providers pup ON pup.product_ID = p.ID
WHERE pup.user_ID = @c1_seller_id AND pup.status = b'1' AND p.status = b'1' AND p.current_stock >= 5
ORDER BY p.ID LIMIT 5;
SELECT SUM(ci.quantity * p.current_price) INTO @c1_total
FROM tbd_carts_items ci INNER JOIN tb_products p ON p.ID = ci.product_ID WHERE ci.cart_ID = @c1_cart_id;
INSERT INTO tb_buyer_orders (seller_ID, subtotal, shipping_cost, fulfillment_status, status, creation_date)
VALUES (@c1_seller_id, @c1_total, 0, 'Pending', b'1', NOW());
SET @c1_order_id = LAST_INSERT_ID();
INSERT INTO tbd_order_items (seller_order_ID, product_ID, provider_ID, product_name, quantity, unit_price, creation_date)
SELECT @c1_order_id, p.ID, ci.provider_ID, p.name, ci.quantity, p.current_price, NOW()
FROM tbd_carts_items ci INNER JOIN tb_products p ON p.ID = ci.product_ID WHERE ci.cart_ID = @c1_cart_id;
UPDATE tb_carts SET status = b'0', last_update = NOW() WHERE ID = @c1_cart_id;

INSERT INTO tb_user_addresses (user_ID, address_label, recipient_name, recipient_phone, delivery_instructions, is_default, status, creation_date)
VALUES (@c1_user_id, 'Casa', 'Carlos Mendoza Ruiz', '7761002233', 'Av. Juarez 104, Centro, Huauchinango, Puebla, CP 73160', 1, b'1', NOW());
SET @c1_address_id = LAST_INSERT_ID();
INSERT INTO tbd_address_components (address_ID, value, component_type, status, creation_date) VALUES
(@c1_address_id, 'Av. Juarez 104', 'street', b'1', NOW()),
(@c1_address_id, 'Centro', 'neighborhood', b'1', NOW()),
(@c1_address_id, 'Huauchinango, Puebla', 'city_state', b'1', NOW()),
(@c1_address_id, '73160', 'postal_code', b'1', NOW());

SELECT ID INTO @c1_type FROM tbc_payment_methods_types WHERE status = b'1' AND (code LIKE '%DEBIT%' OR description LIKE '%debito%' OR description LIKE '%débito%') LIMIT 1;
INSERT INTO tbd_user_payment_methods (user_ID, payment_method_type_ID, provider, provider_method_ref, label, last_four, is_default, status, creation_date)
VALUES (@c1_user_id, @c1_type, 'SIMULATED_CARD', '4152313890123456', 'Tarjeta de debito simulada', '3456', 1, b'1', NOW());
SET @c1_method_id = LAST_INSERT_ID();
INSERT INTO tb_payments (order_ID, user_payment_method_ID, amount, status, creation_date, created_by)
VALUES (@c1_order_id, @c1_method_id, @c1_total, b'1', NOW(), 'AppWeb');
SET @c1_payment_id = LAST_INSERT_ID();
INSERT INTO tb_payment_transaction (payment_ID, transaction_ref, amount, status, creation_date, created_by)
VALUES (@c1_payment_id, 'AUTHORIZED:AUTH-7B0019', @c1_total, b'1', NOW(), 'AppWeb');
-- El esquema no tiene tablas de roles; AppWeb registra aquí la acción de pago del comprador.
UPDATE tb_buyer_orders SET fulfillment_status = 'Sent', last_update = NOW() WHERE ID = @c1_order_id;
UPDATE tb_products p INNER JOIN tbd_order_items oi ON oi.product_ID = p.ID
SET p.current_stock = p.current_stock - oi.quantity
WHERE oi.seller_order_ID = @c1_order_id AND p.current_stock >= oi.quantity;
INSERT INTO tb_shipments (order_ID, address_ID, carrier, tracking_number, status, creation_date, created_by)
VALUES (@c1_order_id, @c1_address_id, 'DOMICILIO', 'GUIA-MX-10001-DELIVERED', b'1', NOW(), 'AppWeb');


-- CASO 2: Compra con detalles en el ultimo pago, reclamacion y reenvio
SELECT u.ID INTO @c2_user_id FROM tb_users u LEFT JOIN tb_carts c ON c.user_ID = u.ID
WHERE u.status = b'1' AND c.ID IS NULL ORDER BY u.ID LIMIT 1 OFFSET 10;
SELECT pup.user_ID INTO @c2_seller_id FROM tbd_products_users_providers pup
INNER JOIN tb_products p ON p.ID = pup.product_ID
WHERE pup.status = b'1' AND p.status = b'1' AND p.current_stock >= 5
GROUP BY pup.user_ID HAVING COUNT(DISTINCT p.ID) >= 10 LIMIT 1;
INSERT INTO tb_carts (user_ID, status, creation_date) VALUES (@c2_user_id, b'1', NOW());
SET @c2_cart_id = LAST_INSERT_ID();
INSERT INTO tbd_carts_items (cart_ID, provider_ID, product_ID, quantity, creation_date)
SELECT @c2_cart_id, pup.user_ID, p.ID, 1 + MOD(p.ID, 5), NOW()
FROM tb_products p INNER JOIN tbd_products_users_providers pup ON pup.product_ID = p.ID
WHERE pup.user_ID = @c2_seller_id AND pup.status = b'1' AND p.status = b'1' AND p.current_stock >= 5
ORDER BY RAND() LIMIT 10;
SELECT SUM(ci.quantity * p.current_price) INTO @c2_total FROM tbd_carts_items ci
INNER JOIN tb_products p ON p.ID = ci.product_ID WHERE ci.cart_ID = @c2_cart_id;
INSERT INTO tb_buyer_orders (seller_ID, subtotal, shipping_cost, fulfillment_status, status, creation_date)
VALUES (@c2_seller_id, @c2_total, 0, 'Pending', b'1', NOW());
SET @c2_order_id = LAST_INSERT_ID();
INSERT INTO tbd_order_items (seller_order_ID, product_ID, provider_ID, product_name, quantity, unit_price, creation_date)
SELECT @c2_order_id, p.ID, ci.provider_ID, p.name, ci.quantity, p.current_price, NOW()
FROM tbd_carts_items ci INNER JOIN tb_products p ON p.ID = ci.product_ID WHERE ci.cart_ID = @c2_cart_id;
UPDATE tb_carts SET status = b'0', last_update = NOW() WHERE ID = @c2_cart_id;
INSERT INTO tb_user_addresses (user_ID, address_label, recipient_name, recipient_phone, delivery_instructions, status, creation_date)
VALUES (@c2_user_id, 'Trabajo', 'Usuario caso 2', NULL, 'Blvd. Tecnologico 500, Oficina 4B, Puebla, Puebla, CP 72000', b'1', NOW());
SET @c2_address_id = LAST_INSERT_ID();
SELECT ID INTO @c2_type FROM tbc_payment_methods_types WHERE status = b'1' AND (code LIKE '%CREDIT%' OR description LIKE '%credito%' OR description LIKE '%crédito%') LIMIT 1;
INSERT INTO tbd_user_payment_methods (user_ID, payment_method_type_ID, provider, provider_method_ref, label, last_four, status, creation_date)
VALUES (@c2_user_id, @c2_type, 'SIMULATED_CARD', '5412750123456789', 'Tarjeta de credito simulada', '6789', b'1', NOW());
SET @c2_method_id = LAST_INSERT_ID();
SET @c2_monthly = ROUND(@c2_total / 6, 2);
INSERT INTO tb_payments (order_ID, user_payment_method_ID, amount, status, creation_date, created_by) VALUES (@c2_order_id, @c2_method_id, @c2_monthly, b'1', NOW(), 'AppMobile'); SET @c2_pay1 = LAST_INSERT_ID();
INSERT INTO tb_payment_transaction (payment_ID, transaction_ref, amount, status, creation_date, created_by) VALUES (@c2_pay1, 'AUTHORIZED:MSI-01', @c2_monthly, b'1', NOW(), 'AppMobile');
INSERT INTO tb_payments (order_ID, user_payment_method_ID, amount, status, creation_date, created_by) VALUES (@c2_order_id, @c2_method_id, @c2_monthly, b'1', NOW(), 'AppMobile'); SET @c2_pay2 = LAST_INSERT_ID();
INSERT INTO tb_payment_transaction (payment_ID, transaction_ref, amount, status, creation_date, created_by) VALUES (@c2_pay2, 'AUTHORIZED:MSI-02', @c2_monthly, b'1', NOW(), 'AppMobile');
INSERT INTO tb_payments (order_ID, user_payment_method_ID, amount, status, creation_date, created_by) VALUES (@c2_order_id, @c2_method_id, @c2_monthly, b'1', NOW(), 'AppMobile'); SET @c2_pay3 = LAST_INSERT_ID();
INSERT INTO tb_payment_transaction (payment_ID, transaction_ref, amount, status, creation_date, created_by) VALUES (@c2_pay3, 'AUTHORIZED:MSI-03', @c2_monthly, b'1', NOW(), 'AppMobile');
INSERT INTO tb_payments (order_ID, user_payment_method_ID, amount, status, creation_date, created_by) VALUES (@c2_order_id, @c2_method_id, @c2_monthly, b'1', NOW(), 'AppMobile'); SET @c2_pay4 = LAST_INSERT_ID();
INSERT INTO tb_payment_transaction (payment_ID, transaction_ref, amount, status, creation_date, created_by) VALUES (@c2_pay4, 'AUTHORIZED:MSI-04', @c2_monthly, b'1', NOW(), 'AppMobile');
INSERT INTO tb_payments (order_ID, user_payment_method_ID, amount, status, creation_date, created_by) VALUES (@c2_order_id, @c2_method_id, @c2_monthly, b'1', NOW(), 'AppMobile'); SET @c2_pay5 = LAST_INSERT_ID();
INSERT INTO tb_payment_transaction (payment_ID, transaction_ref, amount, status, creation_date, created_by) VALUES (@c2_pay5, 'AUTHORIZED:MSI-05', @c2_monthly, b'1', NOW(), 'AppMobile');
INSERT INTO tb_payments (order_ID, user_payment_method_ID, amount, status, creation_date, created_by) VALUES (@c2_order_id, @c2_method_id, @c2_monthly, b'0', NOW(), 'AppMobile'); SET @c2_pay6 = LAST_INSERT_ID();
INSERT INTO tb_payment_transaction (payment_ID, transaction_ref, amount, status, creation_date, created_by) VALUES (@c2_pay6, 'REJECTED:CREDIT_LIMIT_EXCEEDED', @c2_monthly, b'0', NOW(), 'AppMobile');
UPDATE tb_buyer_orders SET fulfillment_status = 'Sent', last_update = NOW() WHERE ID = @c2_order_id;
INSERT INTO tb_shipments (order_ID, address_ID, carrier, tracking_number, status, creation_date, created_by)
VALUES (@c2_order_id, @c2_address_id, 'DOMICILIO', 'GUIA-MX-20001-DELIVERED', b'1', NOW(), 'AppMobile');
SELECT product_ID INTO @c2_damaged FROM tbd_order_items WHERE seller_order_ID = @c2_order_id LIMIT 1;
INSERT INTO tb_returns (order_ID, reason, status, creation_date, created_by)
VALUES (@c2_order_id, 'Producto recibido con dano fisico; aprobado para reenvio', b'1', NOW(), 'AppMobile');
SET @c2_return_id = LAST_INSERT_ID();
INSERT INTO tbd_return_items (return_ID, product_ID, quantity, creation_date) VALUES (@c2_return_id, @c2_damaged, 1, NOW());
INSERT INTO tb_shipments (order_ID, address_ID, carrier, tracking_number, status, creation_date, created_by)
VALUES (@c2_order_id, @c2_address_id, 'REENVIO_DOMICILIO', 'GUIA-REENVIO-20002-DELIVERED', b'1', NOW(), 'AppMobile');


-- CASO 3: Compra exitosa con cancelacion parcial, ajuste y reembolso parcial
SELECT u.ID INTO @c3_user_id FROM tb_users u LEFT JOIN tb_carts c ON c.user_ID = u.ID
WHERE u.status = b'1' AND c.ID IS NULL ORDER BY u.ID LIMIT 1 OFFSET 25;
SELECT pc.category_ID, pup.user_ID INTO @c3_category, @c3_seller
FROM tbd_products_categorias pc INNER JOIN tb_products p ON p.ID = pc.product_ID
INNER JOIN tbd_products_users_providers pup ON pup.product_ID = p.ID
WHERE p.status = b'1' AND p.current_stock >= 10 AND pup.status = b'1'
GROUP BY pc.category_ID, pup.user_ID HAVING COUNT(DISTINCT p.ID) >= 3 LIMIT 1;
INSERT INTO tb_carts (user_ID, status, creation_date) VALUES (@c3_user_id, b'1', NOW()); SET @c3_cart_id = LAST_INSERT_ID();
INSERT INTO tbd_carts_items (cart_ID, provider_ID, product_ID, quantity, creation_date)
SELECT @c3_cart_id, pup.user_ID, p.ID, 1 + MOD(p.ID, 10), NOW()
FROM tb_products p INNER JOIN tbd_products_categorias pc ON pc.product_ID = p.ID
INNER JOIN tbd_products_users_providers pup ON pup.product_ID = p.ID
WHERE pc.category_ID = @c3_category AND pup.user_ID = @c3_seller AND p.status = b'1' AND p.current_stock >= 10
ORDER BY p.ID LIMIT 3;
SELECT SUM(ci.quantity * p.current_price) INTO @c3_total FROM tbd_carts_items ci INNER JOIN tb_products p ON p.ID = ci.product_ID WHERE ci.cart_ID = @c3_cart_id;
INSERT INTO tb_buyer_orders (seller_ID, subtotal, shipping_cost, fulfillment_status, status, creation_date) VALUES (@c3_seller, @c3_total, 0, 'Pending', b'1', NOW()); SET @c3_order_id = LAST_INSERT_ID();
INSERT INTO tbd_order_items (seller_order_ID, product_ID, provider_ID, product_name, quantity, unit_price, creation_date)
SELECT @c3_order_id, p.ID, ci.provider_ID, p.name, ci.quantity, p.current_price, NOW() FROM tbd_carts_items ci INNER JOIN tb_products p ON p.ID = ci.product_ID WHERE ci.cart_ID = @c3_cart_id;
UPDATE tb_carts SET status = b'0', last_update = NOW() WHERE ID = @c3_cart_id;
INSERT INTO tb_user_addresses (user_ID, address_label, recipient_name, delivery_instructions, status, creation_date) VALUES (@c3_user_id, 'Casa Papas', 'Usuario caso 3', 'Calle Hidalgo 22, El Cerrito, Huauchinango, Puebla', b'1', NOW()); SET @c3_address_id = LAST_INSERT_ID();
SELECT ID INTO @c3_type FROM tbc_payment_methods_types WHERE status = b'1' AND (code LIKE '%DIGITAL%' OR code LIKE '%SPIN%' OR description LIKE '%Spin%') LIMIT 1;
INSERT INTO tbd_user_payment_methods (user_ID, payment_method_type_ID, provider, provider_method_ref, label, last_four, status, creation_date)
VALUES (@c3_user_id, @c3_type, 'SPIN', '4213160098765432', 'Tarjeta digital Spin simulada', '5432', b'1', NOW()); SET @c3_method_id = LAST_INSERT_ID();
INSERT INTO tb_payments (order_ID, user_payment_method_ID, amount, status, creation_date, created_by) VALUES (@c3_order_id, @c3_method_id, @c3_total, b'1', NOW(), 'AppWeb'); SET @c3_payment_id = LAST_INSERT_ID();
INSERT INTO tb_payment_transaction (payment_ID, transaction_ref, amount, status, creation_date, created_by) VALUES (@c3_payment_id, 'AUTHORIZED:SPIN-CASH-SIMULATED', @c3_total, b'1', NOW(), 'AppWeb');
UPDATE tb_buyer_orders SET fulfillment_status = 'Sent', last_update = NOW() WHERE ID = @c3_order_id;
SELECT ID, product_ID, quantity, unit_price INTO @c3_item_id, @c3_product_id, @c3_qty, @c3_price FROM tbd_order_items WHERE seller_order_ID = @c3_order_id ORDER BY ID LIMIT 1;
INSERT INTO tb_order_cancellations (order_ID, reason, status, creation_date, created_by) VALUES (@c3_order_id, 'Cancelacion parcial solicitada antes del despacho', b'1', NOW(), 'AppWeb'); SET @c3_cancel_id = LAST_INSERT_ID();
INSERT INTO tbd_cancellation_items (cancellation_ID, product_ID, quantity, creation_date) VALUES (@c3_cancel_id, @c3_product_id, @c3_qty, NOW());
DELETE FROM tbd_order_items WHERE ID = @c3_item_id;
SELECT SUM(quantity * unit_price) INTO @c3_adjusted_total FROM tbd_order_items WHERE seller_order_ID = @c3_order_id;
UPDATE tb_buyer_orders SET subtotal = @c3_adjusted_total, last_update = NOW() WHERE ID = @c3_order_id;
INSERT INTO tb_refunds (order_ID, reason, amount, status, creation_date, created_by) VALUES (@c3_order_id, 'Reembolso por cancelacion parcial', @c3_qty * @c3_price, b'1', NOW(), 'AppWeb');
INSERT INTO tb_shipments (order_ID, address_ID, carrier, tracking_number, status, creation_date, created_by) VALUES (@c3_order_id, @c3_address_id, 'DOMICILIO', 'GUIA-MX-30001-DELIVERED', b'1', NOW(), 'AppWeb');


-- CASO 4: Compra del mismo proveedor con entrega en punto de recoleccion
SELECT u.ID INTO @c4_user_id FROM tb_users u LEFT JOIN tb_carts c ON c.user_ID = u.ID WHERE u.status = b'1' AND c.ID IS NULL ORDER BY u.ID LIMIT 1 OFFSET 40;
SELECT pup.user_ID INTO @c4_seller FROM tbd_products_users_providers pup INNER JOIN tb_products p ON p.ID = pup.product_ID
WHERE pup.status = b'1' AND p.status = b'1' AND p.current_stock >= 3 GROUP BY pup.user_ID HAVING COUNT(DISTINCT p.ID) >= 3 LIMIT 1;
INSERT INTO tb_carts (user_ID, status, creation_date) VALUES (@c4_user_id, b'1', NOW()); SET @c4_cart_id = LAST_INSERT_ID();
INSERT INTO tbd_carts_items (cart_ID, provider_ID, product_ID, quantity, creation_date)
SELECT @c4_cart_id, pup.user_ID, p.ID, 1 + MOD(p.ID, 3), NOW() FROM tb_products p INNER JOIN tbd_products_users_providers pup ON pup.product_ID = p.ID
WHERE pup.user_ID = @c4_seller AND pup.status = b'1' AND p.status = b'1' AND p.current_stock >= 3 ORDER BY p.ID LIMIT 3;
SELECT SUM(ci.quantity * p.current_price) INTO @c4_total FROM tbd_carts_items ci INNER JOIN tb_products p ON p.ID = ci.product_ID WHERE ci.cart_ID = @c4_cart_id;
INSERT INTO tb_buyer_orders (seller_ID, subtotal, shipping_cost, fulfillment_status, status, creation_date) VALUES (@c4_seller, @c4_total, 0, 'Pending', b'1', NOW()); SET @c4_order_id = LAST_INSERT_ID();
INSERT INTO tbd_order_items (seller_order_ID, product_ID, provider_ID, product_name, quantity, unit_price, creation_date)
SELECT @c4_order_id, p.ID, ci.provider_ID, p.name, ci.quantity, p.current_price, NOW() FROM tbd_carts_items ci INNER JOIN tb_products p ON p.ID = ci.product_ID WHERE ci.cart_ID = @c4_cart_id;
UPDATE tb_carts SET status = b'0', last_update = NOW() WHERE ID = @c4_cart_id;
INSERT INTO tb_user_addresses (user_ID, address_label, recipient_name, delivery_instructions, status, creation_date) VALUES (@c4_user_id, 'Hogar', 'Usuario caso 4', 'Calle Reforma 88, La Joya, Huauchinango, Puebla', b'1', NOW()); SET @c4_address_id = LAST_INSERT_ID();
SELECT ID INTO @c4_type FROM tbc_payment_methods_types WHERE status = b'1' AND (code LIKE '%SPEI%' OR code LIKE '%TRANSFER%' OR description LIKE '%SPEI%') LIMIT 1;
INSERT INTO tbd_user_payment_methods (user_ID, payment_method_type_ID, provider, provider_method_ref, label, last_four, status, creation_date) VALUES (@c4_user_id, @c4_type, 'SPEI', '6461801234567890', 'Transferencia SPEI simulada', '7890', b'1', NOW()); SET @c4_method_id = LAST_INSERT_ID();
INSERT INTO tb_payments (order_ID, user_payment_method_ID, amount, status, creation_date, created_by) VALUES (@c4_order_id, @c4_method_id, @c4_total, b'1', NOW(), 'AppWeb'); SET @c4_payment_id = LAST_INSERT_ID();
INSERT INTO tb_payment_transaction (payment_ID, transaction_ref, amount, status, creation_date, created_by) VALUES (@c4_payment_id, 'AUTHORIZED:SPEI-REF-4088-CASH-SIMULATED', @c4_total, b'1', NOW(), 'AppWeb');
UPDATE tb_buyer_orders SET fulfillment_status = 'Sent', last_update = NOW() WHERE ID = @c4_order_id;
INSERT INTO tb_shipments (order_ID, address_ID, carrier, tracking_number, status, creation_date, created_by) VALUES (@c4_order_id, @c4_address_id, 'PUNTO_RECOLECCION', 'PICKUP-SUCURSAL-CENTRO-40001-DELIVERED', b'1', NOW(), 'AppWeb');


-- CASO 5: Compra fallida por falta de inventario y reasignacion del cupon
SELECT u.ID INTO @c5_user_id FROM tb_users u LEFT JOIN tb_carts c ON c.user_ID = u.ID WHERE u.status = b'1' AND c.ID IS NULL ORDER BY u.ID LIMIT 1 OFFSET 55;
SELECT p.ID, p.current_price, p.current_stock, pup.user_ID INTO @c5_product, @c5_price, @c5_stock, @c5_seller
FROM tb_products p INNER JOIN tbd_products_users_providers pup ON pup.product_ID = p.ID
WHERE p.status = b'1' AND p.current_stock BETWEEN 1 AND 4 AND pup.status = b'1' LIMIT 1;
INSERT INTO tb_carts (user_ID, status, creation_date) VALUES (@c5_user_id, b'1', NOW()); SET @c5_cart_id = LAST_INSERT_ID();
INSERT INTO tbd_carts_items (cart_ID, provider_ID, product_ID, quantity, creation_date) VALUES (@c5_cart_id, @c5_seller, @c5_product, 5, NOW());
SET @c5_total = 5 * @c5_price;
INSERT INTO tb_buyer_orders (seller_ID, subtotal, shipping_cost, fulfillment_status, status, creation_date) VALUES (@c5_seller, @c5_total, 0, 'Pending', b'1', NOW()); SET @c5_order_id = LAST_INSERT_ID();
INSERT INTO tbd_order_items (seller_order_ID, product_ID, provider_ID, product_name, quantity, unit_price, creation_date)
SELECT @c5_order_id, p.ID, @c5_seller, p.name, 5, @c5_price, NOW() FROM tb_products p WHERE p.ID = @c5_product;
UPDATE tb_carts SET status = b'0', last_update = NOW() WHERE ID = @c5_cart_id;
INSERT INTO tb_user_addresses (user_ID, address_label, recipient_name, delivery_instructions, status, creation_date) VALUES (@c5_user_id, 'Hogar', 'Usuario caso 5', 'Calle Zaragoza 15, Santa Catarina, Huauchinango, Puebla', b'1', NOW()); SET @c5_address_id = LAST_INSERT_ID();
SELECT ID INTO @c5_type FROM tbc_payment_methods_types WHERE status = b'1' AND (code LIKE '%COUPON%' OR code LIKE '%CUPON%' OR description LIKE '%cupon%' OR description LIKE '%cupón%') LIMIT 1;
INSERT INTO tbd_user_payment_methods (user_ID, payment_method_type_ID, provider, provider_method_ref, label, status, creation_date) VALUES (@c5_user_id, @c5_type, 'GIFT_COUPON', 'GIFT-CARD-7B-2026-C5', 'Cupon de regalo simulado', b'1', NOW()); SET @c5_coupon_id = LAST_INSERT_ID();
INSERT INTO tb_payments (order_ID, user_payment_method_ID, amount, status, creation_date, created_by) VALUES (@c5_order_id, @c5_coupon_id, @c5_total, b'0', NOW(), 'AppMobile'); SET @c5_payment_id = LAST_INSERT_ID();
INSERT INTO tb_order_cancellations (order_ID, reason, status, creation_date, created_by) VALUES (@c5_order_id, 'Cancelacion automatica: solicitadas 5 unidades y disponibles menos de 5', b'1', NOW(), 'AppMobile'); SET @c5_cancel_id = LAST_INSERT_ID();
INSERT INTO tbd_cancellation_items (cancellation_ID, product_ID, quantity, creation_date) VALUES (@c5_cancel_id, @c5_product, 5, NOW());
UPDATE tb_buyer_orders SET fulfillment_status = 'Canceled', status = b'0', last_update = NOW() WHERE ID = @c5_order_id AND @c5_stock < 5;
-- La fila del cupon queda activa y asociada al usuario, que es lo maximo que permite el esquema.
UPDATE tbd_user_payment_methods SET status = b'1', user_ID = @c5_user_id, last_update = NOW() WHERE ID = @c5_coupon_id;
