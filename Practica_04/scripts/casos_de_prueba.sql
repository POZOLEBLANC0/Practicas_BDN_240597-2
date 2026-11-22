USE db_test_7b;

-- =========================================================
-- 0. Preparación de catálogos
-- =========================================================
INSERT IGNORE INTO tbc_payment_methods_types (ID, code, description, status) VALUES
(1, 'DEBIT_CARD', 'Tarjeta de débito', b'1'),
(2, 'CREDIT_CARD', 'Tarjeta de crédito', b'1'),
(3, 'DIGITAL_CARD', 'Tarjeta digital', b'1'),
(4, 'SPEI', 'Transferencia SPEI', b'1'),
(5, 'GIFT_COUPON', 'Cupón de regalo', b'1');

-- =========================================================
-- caso 1: Compra Exitosa, sin modificaciones [CONEXIÓN: 'app_web'@'%']
-- =========================================================
-- 1- [ROL: user_not_registered] SET ROLE 'user_not_registered'; y registro de usuario nuevo en tb_users y tb_people mediante INSERT directo
SET ROLE 'user_not_registered';
INSERT INTO tb_users (email, nick, password, status) VALUES ('caso1.comprador@example.test', 'caso1_comprador', '$2y$10$hash_simulado_no_autenticable', b'1');
SET @u1 = LAST_INSERT_ID();
INSERT INTO tb_people (user_ID, given_names, family_names, birth_date, gender, country_code, phone, status)
VALUES (@u1, 'Comprador', 'Caso Uno', '1995-04-12', 'Prefiero no decirlo', 'MX', '5550000001', b'1');

-- 2- [ROL: common] Cambio de rol (SET ROLE 'common';) y selección de 5 productos disponibles (verificar status = b'1' y stock disponible en tb_products y tbd_products_users_providers)
SET ROLE 'common';
-- Las cantidades quedan entre 1 y 5; cada par proviene del proveedor activo y del producto activo con stock suficiente.
INSERT INTO tb_carts (user_ID, status) VALUES (@u1, b'1');
SET @c1 = LAST_INSERT_ID();
-- 3- [ROL: common] Creación de 1 carrito de compra en tb_carts para el usuario insertado por app_web
-- 4- [ROL: common] Inserción de los 5 productos con diferentes cantidades en tbd_carts_items
INSERT INTO tbd_carts_items (cart_ID, provider_ID, product_ID, quantity)
SELECT @c1, pp.user_ID, p.ID, 1 + MOD(p.ID, 5)
FROM tb_products p JOIN tbd_products_users_providers pp ON pp.product_ID=p.ID
WHERE p.status=b'1' AND pp.status=b'1' AND p.current_stock >= 1 + MOD(p.ID,5)
ORDER BY p.ID LIMIT 5;
-- 5- [ROL: common] Creación de la orden de compra en tb_buyer_orders (fulfillment_status = 'Pending') y sus líneas en tbd_order_items
INSERT INTO tb_buyer_orders (seller_ID, subtotal, shipping_cost, fulfillment_status, status)
SELECT MIN(ci.provider_ID), SUM(ci.quantity*p.current_price), 0.00, 'Pending', b'1'
FROM tbd_carts_items ci JOIN tb_products p ON p.ID=ci.product_ID WHERE ci.cart_ID=@c1;
SET @o1 = LAST_INSERT_ID();
INSERT INTO tbd_order_items (seller_order_ID, product_ID, provider_ID, product_name, quantity, unit_price)
SELECT @o1, ci.product_ID, ci.provider_ID, p.name, ci.quantity, p.current_price
FROM tbd_carts_items ci JOIN tb_products p ON p.ID=ci.product_ID WHERE ci.cart_ID=@c1;
-- 6- [ROL: common] Registro del domicilio de envío en tb_user_addresses y sus componentes en tbd_address_components
INSERT INTO tb_user_addresses (user_ID, address_label, recipient_name, recipient_phone, delivery_instructions, is_default, status)
VALUES (@u1, 'Hogar', 'Comprador Caso Uno', '5550000001', 'Entregar en recepción', 1, b'1');
SET @a1 = LAST_INSERT_ID();
INSERT INTO tbd_address_components (address_ID, value, component_type) VALUES
(@a1, 'Av. Siempre Viva 123', 'street'), (@a1, 'Centro', 'neighborhood'),
(@a1, 'Puebla', 'city'), (@a1, 'Puebla', 'state'), (@a1, '72000', 'postal_code'), (@a1, 'MX', 'country');
-- 7- [ROL: common] Registro del método de pago con tarjeta de débito (16 dígitos simulados) en tb_payment_methods y tbd_user_payment_methods
INSERT INTO tb_payment_methods (user_ID, name, description, status, created_by) VALUES (@u1, 'Débito simulada', 'DEBIT_CARD terminación 0001', b'1', USER());
SET @pm1 = LAST_INSERT_ID();
INSERT INTO tbd_user_payment_methods (user_ID, payment_method_type_ID, provider, provider_method_ref, label, last_four, is_default, status)
VALUES (@u1, 1, 'Banco Demo', '4111111111110001', 'Débito Caso 1', '0001', 1, b'1');
SET @upm1 = LAST_INSERT_ID();
-- 8- [ROL: buyer] Activación de rol 'buyer' (SET ROLE 'buyer';) al pagar y registro de 1 pago único en tb_payments (status = b'1')
SET ROLE 'buyer';
INSERT INTO tb_payments (order_ID, user_payment_method_ID, amount, status, created_by)
SELECT @o1, @upm1, subtotal+shipping_cost, b'1', USER() FROM tb_buyer_orders WHERE ID=@o1;
SET @pay1 = LAST_INSERT_ID();
-- 9- [ROL: buyer] Registro y autorización de la transacción bancaria en tb_payment_transaction (status = b'1')
INSERT INTO tb_payment_transaction (payment_ID, transaction_ref, amount, status, created_by)
SELECT @pay1, 'TX-CASO1-0001', amount, b'1', USER() FROM tb_payments WHERE ID=@pay1;
-- 10- [ROL: buyer] Procesamiento de la orden marcándola como atendida (UPDATE tb_buyer_orders SET fulfillment_status = 'Accepted') y descuento de stock con UPDATE en tb_products
UPDATE tb_buyer_orders SET fulfillment_status='Accepted' WHERE ID=@o1;
UPDATE tb_products p JOIN tbd_order_items oi ON oi.product_ID=p.ID SET p.current_stock=p.current_stock-oi.quantity WHERE oi.seller_order_ID=@o1;
-- 11- [ROL: buyer] Entrega del producto en casa (INSERT en tb_shipments y UPDATE tb_buyer_orders SET fulfillment_status = 'Delivered')
INSERT INTO tb_shipments (order_ID, address_ID, carrier, tracking_number, status, created_by) VALUES (@o1, @a1, 'Mensajería Demo', 'TR-CASO1-0001', b'1', USER());
UPDATE tb_buyer_orders SET fulfillment_status='Delivered' WHERE ID=@o1;

-- =========================================================
-- caso 2: Compra con detalles en el último pago y con reclamación y reenvío [CONEXIÓN: superadmin]
-- =========================================================
-- CAMBIO DE SESIÓN: desde aquí ejecutar conectado como usuario superadmin (por ejemplo 'mario.banda'@'%').
SET ROLE 'superadmin';
-- 1- Selección de usuario ya registrado y creación de 1 carrito en tb_carts con 10 productos aleatorios (cantidades entre 1 y 5) en tbd_carts_items
SET @u2=3;
-- Ejecutar este INSERT y el SET siguiente en la misma conexión; LAST_INSERT_ID() captura también el carrito existente si se reejecuta el caso.
INSERT INTO tb_carts (user_ID,status) VALUES (@u2,b'1') ON DUPLICATE KEY UPDATE ID=LAST_INSERT_ID(ID); SET @c2=LAST_INSERT_ID();
INSERT IGNORE INTO tbd_carts_items (cart_ID,provider_ID,product_ID,quantity)
SELECT (SELECT ID FROM tb_carts WHERE user_ID=3),pp.user_ID,p.ID,1+MOD(p.ID,5) FROM tb_products p JOIN tbd_products_users_providers pp ON pp.product_ID=p.ID
WHERE p.status=b'1' AND pp.status=b'1' AND p.current_stock>=1+MOD(p.ID,5) ORDER BY p.ID LIMIT 10;
-- 2- Creación de la orden de compra en tb_buyer_orders y tbd_order_items
INSERT INTO tb_buyer_orders (seller_ID,subtotal,shipping_cost,fulfillment_status,status) SELECT MIN(ci.provider_ID),SUM(ci.quantity*p.current_price),0,'Pending',b'1' FROM tbd_carts_items ci JOIN tb_products p ON p.ID=ci.product_ID WHERE ci.cart_ID=(SELECT ID FROM tb_carts WHERE user_ID=3); SET @o2=LAST_INSERT_ID();
INSERT INTO tbd_order_items (seller_order_ID,product_ID,provider_ID,product_name,quantity,unit_price) SELECT @o2,ci.product_ID,ci.provider_ID,p.name,ci.quantity,p.current_price FROM tbd_carts_items ci JOIN tb_products p ON p.ID=ci.product_ID WHERE ci.cart_ID=(SELECT ID FROM tb_carts WHERE user_ID=3);
-- 3- Registro de domicilio de envío distinto al hogar (address_label = 'Trabajo') en tb_user_addresses y tbd_address_components
INSERT INTO tb_user_addresses (user_ID,address_label,recipient_name,recipient_phone,is_default,status) VALUES (@u2,'Trabajo','Usuario Caso Dos','5550000002',0,b'1'); SET @a2=LAST_INSERT_ID();
INSERT INTO tbd_address_components (address_ID,value,component_type) VALUES (@a2,'Calle Oficina 200','street'),(@a2,'Industrial','neighborhood'),(@a2,'Puebla','city'),(@a2,'Puebla','state'),(@a2,'72000','postal_code'),(@a2,'MX','country');
-- 4- Registro de método de pago con tarjeta de crédito (16 dígitos simulados) en tb_payment_methods y tbd_user_payment_methods
INSERT INTO tb_payment_methods (user_ID,name,description,status,created_by) VALUES (@u2,'Crédito simulada','CREDIT_CARD terminación 0002',b'1',USER());
INSERT INTO tbd_user_payment_methods (user_ID,payment_method_type_ID,provider,provider_method_ref,label,last_four,status) VALUES (@u2,2,'Banco Demo','5555555555550002','Crédito Caso 2','0002',b'1'); SET @upm2=LAST_INSERT_ID();
-- 5- Activación de rol 'buyer' y registro de 6 pagos mensuales (1/6 del total cada uno) en tb_payments
SET ROLE 'buyer';
INSERT INTO tb_payments (order_ID,user_payment_method_ID,amount,status,created_by) SELECT @o2,@upm2,(subtotal+shipping_cost)/6,b'1',USER() FROM tb_buyer_orders WHERE ID=@o2; SET @p21=LAST_INSERT_ID();
INSERT INTO tb_payments (order_ID,user_payment_method_ID,amount,status,created_by) SELECT @o2,@upm2,(subtotal+shipping_cost)/6,b'1',USER() FROM tb_buyer_orders WHERE ID=@o2; SET @p22=LAST_INSERT_ID();
INSERT INTO tb_payments (order_ID,user_payment_method_ID,amount,status,created_by) SELECT @o2,@upm2,(subtotal+shipping_cost)/6,b'1',USER() FROM tb_buyer_orders WHERE ID=@o2; SET @p23=LAST_INSERT_ID();
INSERT INTO tb_payments (order_ID,user_payment_method_ID,amount,status,created_by) SELECT @o2,@upm2,(subtotal+shipping_cost)/6,b'1',USER() FROM tb_buyer_orders WHERE ID=@o2; SET @p24=LAST_INSERT_ID();
INSERT INTO tb_payments (order_ID,user_payment_method_ID,amount,status,created_by) SELECT @o2,@upm2,(subtotal+shipping_cost)/6,b'1',USER() FROM tb_buyer_orders WHERE ID=@o2; SET @p25=LAST_INSERT_ID();
INSERT INTO tb_payments (order_ID,user_payment_method_ID,amount,status,created_by) SELECT @o2,@upm2,(subtotal+shipping_cost)/6,b'1',USER() FROM tb_buyer_orders WHERE ID=@o2; SET @p26=LAST_INSERT_ID();
-- 6- Registro de transacciones en tb_payment_transaction: 5 autorizadas (status = b'1') y la 6ta rechazada por 'Límite excedido de crédito' (status = b'0' y UPDATE del 6to pago a status = b'0')
INSERT INTO tb_payment_transaction (payment_ID,transaction_ref,amount,status,created_by) SELECT ID,CONCAT('TX-CASO2-',ID),amount,IF(ID=@p26,b'0',b'1'),USER() FROM tb_payments WHERE ID IN (@p21,@p22,@p23,@p24,@p25,@p26);
UPDATE tb_payments SET status=b'0' WHERE ID=@p26;
-- 7- Procesamiento de la orden marcándola como atendida (UPDATE tb_buyer_orders SET fulfillment_status = 'Accepted') y descuento de stock en tb_products
UPDATE tb_buyer_orders SET fulfillment_status='Accepted' WHERE ID=@o2;
UPDATE tb_products p JOIN tbd_order_items oi ON oi.product_ID=p.ID SET p.current_stock=p.current_stock-oi.quantity WHERE oi.seller_order_ID=@o2;
-- 8- Recepción del pedido en domicilio (INSERT en tb_shipments y UPDATE tb_buyer_orders SET fulfillment_status = 'Delivered')
INSERT INTO tb_shipments (order_ID,address_ID,carrier,tracking_number,status,created_by) VALUES (@o2,@a2,'Mensajería Demo','TR-CASO2-0001',b'1',USER()); UPDATE tb_buyer_orders SET fulfillment_status='Delivered' WHERE ID=@o2;
-- 9- Reclamación y devolución de 1 producto que llegó dañado (INSERT en tb_returns y tbd_return_items, UPDATE tb_buyer_orders SET fulfillment_status = 'Returned')
INSERT INTO tb_returns (order_ID,reason,status,created_by) VALUES (@o2,'Producto llegó dañado',b'1',USER()); SET @r2=LAST_INSERT_ID();
INSERT INTO tbd_return_items (return_ID,product_ID,quantity,created_by) SELECT @r2,product_ID,1,USER() FROM tbd_order_items WHERE seller_order_ID=@o2 ORDER BY ID LIMIT 1;
UPDATE tb_buyer_orders SET fulfillment_status='Returned' WHERE ID=@o2;
-- 10- Reenvío del producto en buenas condiciones (nuevo INSERT en tb_shipments, ajuste de stock en tb_products y UPDATE tb_buyer_orders SET fulfillment_status = 'Delivered')
INSERT INTO tb_shipments (order_ID,address_ID,carrier,tracking_number,status,created_by) VALUES (@o2,@a2,'Mensajería Demo','TR-CASO2-REENVIO',b'1',USER());
UPDATE tb_products p JOIN tbd_return_items ri ON ri.product_ID=p.ID SET p.current_stock=p.current_stock-1 WHERE ri.return_ID=@r2;
UPDATE tb_buyer_orders SET fulfillment_status='Delivered' WHERE ID=@o2;

-- =========================================================
-- caso 3: Compra exitosa con cancelación parcial, ajuste y reembolso parcial [CONEXIÓN: superadmin]
-- =========================================================
-- 1- Selección de usuario ya registrado y creación de 1 carrito en tb_carts con 3 productos de la misma categoría (JOIN tbd_products_categorias) con cantidades entre 1 y 10
SET ROLE 'superadmin'; SET @u3=4;
INSERT INTO tb_carts (user_ID,status) VALUES (@u3,b'1') ON DUPLICATE KEY UPDATE ID=LAST_INSERT_ID(ID); SET @c3=LAST_INSERT_ID();
INSERT IGNORE INTO tbd_carts_items (cart_ID,provider_ID,product_ID,quantity)
SELECT (SELECT ID FROM tb_carts WHERE user_ID=4),pp.user_ID,p.ID,1+MOD(p.ID,10) FROM tb_products p JOIN tbd_products_categorias pc ON pc.product_ID=p.ID AND pc.status=b'1' JOIN tbd_products_users_providers pp ON pp.product_ID=p.ID
WHERE p.status=b'1' AND pp.status=b'1' AND p.current_stock>=1+MOD(p.ID,10) AND pc.category_ID=(SELECT MIN(pc2.category_ID) FROM tbd_products_categorias pc2 WHERE pc2.product_ID=p.ID AND pc2.status=b'1') ORDER BY p.ID LIMIT 3;
-- 2- Creación de la orden de compra en tb_buyer_orders y tbd_order_items
INSERT INTO tb_buyer_orders (seller_ID,subtotal,shipping_cost,fulfillment_status,status) SELECT MIN(ci.provider_ID),SUM(ci.quantity*p.current_price),0,'Pending',b'1' FROM tbd_carts_items ci JOIN tb_products p ON p.ID=ci.product_ID WHERE ci.cart_ID=(SELECT ID FROM tb_carts WHERE user_ID=4); SET @o3=LAST_INSERT_ID();
INSERT INTO tbd_order_items (seller_order_ID,product_ID,provider_ID,product_name,quantity,unit_price) SELECT @o3,ci.product_ID,ci.provider_ID,p.name,ci.quantity,p.current_price FROM tbd_carts_items ci JOIN tb_products p ON p.ID=ci.product_ID WHERE ci.cart_ID=(SELECT ID FROM tb_carts WHERE user_ID=4);
-- 3- Registro de domicilio de envío distinto al hogar (address_label = 'Casa Papas') en tb_user_addresses y tbd_address_components
INSERT INTO tb_user_addresses (user_ID,address_label,recipient_name,recipient_phone,is_default,status) VALUES (@u3,'Casa Papas','Usuario Caso Tres','5550000003',0,b'1'); SET @a3=LAST_INSERT_ID();
INSERT INTO tbd_address_components (address_ID,value,component_type) VALUES (@a3,'Privada Familiar 30','street'),(@a3,'La Paz','neighborhood'),(@a3,'Puebla','city'),(@a3,'Puebla','state'),(@a3,'72160','postal_code'),(@a3,'MX','country');
-- 4- Registro de método de pago con tarjeta digital Spin (16 dígitos simulados) en tb_payment_methods y tbd_user_payment_methods
INSERT INTO tb_payment_methods (user_ID,name,description,status,created_by) VALUES (@u3,'Digital Spin simulada','DIGITAL_CARD terminación 0003',b'1',USER());
INSERT INTO tbd_user_payment_methods (user_ID,payment_method_type_ID,provider,provider_method_ref,label,last_four,status) VALUES (@u3,3,'Spin','4000000000000003','Spin Caso 3','0003',b'1'); SET @upm3=LAST_INSERT_ID();
-- 5- Registro de 1 pago único por el costo total en tb_payments y su transacción autorizada en tb_payment_transaction
INSERT INTO tb_payments (order_ID,user_payment_method_ID,amount,status,created_by) SELECT @o3,@upm3,subtotal+shipping_cost,b'1',USER() FROM tb_buyer_orders WHERE ID=@o3; SET @pay3=LAST_INSERT_ID();
INSERT INTO tb_payment_transaction (payment_ID,transaction_ref,amount,status,created_by) SELECT @pay3,'TX-CASO3-0001',amount,b'1',USER() FROM tb_payments WHERE ID=@pay3;
-- 6- Procesamiento de la orden marcándola como atendida (UPDATE tb_buyer_orders SET fulfillment_status = 'Accepted') y descuento de stock en tb_products
UPDATE tb_buyer_orders SET fulfillment_status='Accepted' WHERE ID=@o3; UPDATE tb_products p JOIN tbd_order_items oi ON oi.product_ID=p.ID SET p.current_stock=p.current_stock-oi.quantity WHERE oi.seller_order_ID=@o3;
-- 7- Cancelación de 1 producto del pedido (INSERT en tb_order_cancellations y tbd_cancellation_items, y restauración de stock en tb_products)
INSERT INTO tb_order_cancellations (order_ID,reason,status,created_by) VALUES (@o3,'Cancelación parcial solicitada por el comprador',b'1',USER()); SET @can3=LAST_INSERT_ID();
INSERT INTO tbd_cancellation_items (cancellation_ID,product_ID,quantity,created_by) SELECT @can3,product_ID,1,USER() FROM tbd_order_items WHERE seller_order_ID=@o3 ORDER BY ID LIMIT 1;
UPDATE tb_products p JOIN tbd_cancellation_items ci ON ci.product_ID=p.ID SET p.current_stock=p.current_stock+ci.quantity WHERE ci.cancellation_ID=@can3;
-- 8- Actualización de la orden de compra recalculando subtotal en tb_buyer_orders y eliminando la línea cancelada en tbd_order_items
SET @cancel_product3=(SELECT product_ID FROM tbd_cancellation_items WHERE cancellation_ID=@can3);
SET @refund3=(SELECT unit_price*1 FROM tbd_order_items WHERE seller_order_ID=@o3 AND product_ID=@cancel_product3 ORDER BY ID LIMIT 1);
DELETE FROM tbd_order_items WHERE seller_order_ID=@o3 AND product_ID=@cancel_product3 LIMIT 1;
UPDATE tb_buyer_orders SET subtotal=(SELECT COALESCE(SUM(subtotal),0) FROM tbd_order_items WHERE seller_order_ID=@o3) WHERE ID=@o3;
-- 9- Registro del reembolso por el monto del producto cancelado en tb_refunds (status = b'1')
INSERT INTO tb_refunds (order_ID,reason,amount,status,created_by) VALUES (@o3,'Reembolso por producto cancelado',@refund3,b'1',USER());
-- 10- Registro del envío en tb_shipments (UPDATE tb_buyer_orders SET fulfillment_status = 'Sent')
INSERT INTO tb_shipments (order_ID,address_ID,carrier,tracking_number,status,created_by) VALUES (@o3,@a3,'Mensajería Demo','TR-CASO3-0001',b'1',USER()); UPDATE tb_buyer_orders SET fulfillment_status='Sent' WHERE ID=@o3;
-- 11- Recepción del pedido en casa (UPDATE tb_buyer_orders SET fulfillment_status = 'Delivered')
UPDATE tb_buyer_orders SET fulfillment_status='Delivered' WHERE ID=@o3;

-- =========================================================
-- caso 4: Compra exitosa del mismo proveedor con entrega en el punto de recolección [CONEXIÓN: superadmin]
-- =========================================================
-- 1- Selección de usuario ya registrado y creación de 1 carrito en tb_carts con 3 productos del mismo provider_ID con cantidades entre 1 y 3
SET ROLE 'superadmin'; SET @u4=7;
INSERT INTO tb_carts (user_ID,status) VALUES (@u4,b'1') ON DUPLICATE KEY UPDATE ID=LAST_INSERT_ID(ID); SET @c4=LAST_INSERT_ID();
INSERT IGNORE INTO tbd_carts_items (cart_ID,provider_ID,product_ID,quantity)
SELECT (SELECT ID FROM tb_carts WHERE user_ID=7),pp.user_ID,p.ID,1+MOD(p.ID,3) FROM tb_products p JOIN tbd_products_users_providers pp ON pp.product_ID=p.ID
WHERE p.status=b'1' AND pp.status=b'1' AND p.current_stock>=1+MOD(p.ID,3) AND pp.user_ID=(SELECT pp2.user_ID FROM tbd_products_users_providers pp2 JOIN tb_products p2 ON p2.ID=pp2.product_ID WHERE pp2.status=b'1' AND p2.status=b'1' GROUP BY pp2.user_ID HAVING COUNT(*)>=3 ORDER BY pp2.user_ID LIMIT 1)
ORDER BY p.ID LIMIT 3;
-- 2- Creación de la orden de compra en tb_buyer_orders (con ese provider_ID como seller_ID) y tbd_order_items
INSERT INTO tb_buyer_orders (seller_ID,subtotal,shipping_cost,fulfillment_status,status) SELECT MIN(ci.provider_ID),SUM(ci.quantity*p.current_price),0,'Pending',b'1' FROM tbd_carts_items ci JOIN tb_products p ON p.ID=ci.product_ID WHERE ci.cart_ID=(SELECT ID FROM tb_carts WHERE user_ID=7); SET @o4=LAST_INSERT_ID();
INSERT INTO tbd_order_items (seller_order_ID,product_ID,provider_ID,product_name,quantity,unit_price) SELECT @o4,ci.product_ID,ci.provider_ID,p.name,ci.quantity,p.current_price FROM tbd_carts_items ci JOIN tb_products p ON p.ID=ci.product_ID WHERE ci.cart_ID=(SELECT ID FROM tb_carts WHERE user_ID=7);
-- 3- Registro de domicilio de envío del hogar (address_label = 'Hogar') en tb_user_addresses y tbd_address_components
INSERT INTO tb_user_addresses (user_ID,address_label,recipient_name,recipient_phone,is_default,status) VALUES (@u4,'Hogar','Usuario Caso Cuatro','5550000004',1,b'1'); SET @a4=LAST_INSERT_ID();
INSERT INTO tbd_address_components (address_ID,value,component_type) VALUES (@a4,'Calle Norte 40','street'),(@a4,'Centro','neighborhood'),(@a4,'Puebla','city'),(@a4,'Puebla','state'),(@a4,'72000','postal_code'),(@a4,'MX','country');
-- 4- Registro de método de pago con transferencia SPEI (cuenta/referencia simulada de 16 dígitos) en tb_payment_methods y tbd_user_payment_methods
INSERT INTO tb_payment_methods (user_ID,name,description,status,created_by) VALUES (@u4,'SPEI simulado','SPEI referencia 0004',b'1',USER());
INSERT INTO tbd_user_payment_methods (user_ID,payment_method_type_ID,provider,provider_method_ref,label,last_four,status) VALUES (@u4,4,'Banco Demo','1234567890120004','SPEI Caso 4','0004',b'1'); SET @upm4=LAST_INSERT_ID();
-- 5- Registro de 1 pago único por el costo total en tb_payments y su transacción autorizada en tb_payment_transaction
INSERT INTO tb_payments (order_ID,user_payment_method_ID,amount,status,created_by) SELECT @o4,@upm4,subtotal+shipping_cost,b'1',USER() FROM tb_buyer_orders WHERE ID=@o4; SET @pay4=LAST_INSERT_ID();
INSERT INTO tb_payment_transaction (payment_ID,transaction_ref,amount,status,created_by) SELECT @pay4,'TX-CASO4-0001',amount,b'1',USER() FROM tb_payments WHERE ID=@pay4;
-- 6- Procesamiento de la orden marcándola como atendida (UPDATE tb_buyer_orders SET fulfillment_status = 'Accepted') y descuento de stock en tb_products
UPDATE tb_buyer_orders SET fulfillment_status='Accepted' WHERE ID=@o4; UPDATE tb_products p JOIN tbd_order_items oi ON oi.product_ID=p.ID SET p.current_stock=p.current_stock-oi.quantity WHERE oi.seller_order_ID=@o4;
-- 7- Registro del envío en tb_shipments (UPDATE tb_buyer_orders SET fulfillment_status = 'Sent')
INSERT INTO tb_shipments (order_ID,address_ID,carrier,tracking_number,status,created_by) VALUES (@o4,@a4,'Mensajería Demo','TR-CASO4-0001',b'1',USER()); UPDATE tb_buyer_orders SET fulfillment_status='Sent' WHERE ID=@o4;
-- 8- Recolección del pedido en punto de recolección por ausencia en domicilio (UPDATE tb_shipments indicando punto de recolección y UPDATE tb_buyer_orders SET fulfillment_status = 'Delivered')
UPDATE tb_shipments SET carrier='Punto de recolección Centro',tracking_number='PICKUP-CASO4-0001' WHERE order_ID=@o4;
UPDATE tb_buyer_orders SET fulfillment_status='Delivered' WHERE ID=@o4;

-- =========================================================
-- caso 5: Compra fallida por falta de inventario [CONEXIÓN: superadmin]
-- =========================================================
-- 1- Selección de usuario ya registrado y creación de 1 carrito en tb_carts con 1 producto (cantidad entre 1 y 5, forzando/validando inventario insuficiente con UPDATE previo si es necesario)
SET ROLE 'superadmin'; SET @u5=8;
INSERT INTO tb_carts (user_ID,status) VALUES (@u5,b'1') ON DUPLICATE KEY UPDATE ID=LAST_INSERT_ID(ID); SET @c5=LAST_INSERT_ID();
INSERT IGNORE INTO tbd_carts_items (cart_ID,provider_ID,product_ID,quantity)
SELECT (SELECT ID FROM tb_carts WHERE user_ID=8),pp.user_ID,p.ID,5 FROM tb_products p JOIN tbd_products_users_providers pp ON pp.product_ID=p.ID
WHERE p.status=b'1' AND pp.status=b'1' AND p.current_stock>=5 ORDER BY p.ID LIMIT 1;
-- Simula agotamiento después de agregar al carrito y antes de crear/atender la orden.
UPDATE tb_products p JOIN tbd_carts_items ci ON ci.product_ID=p.ID SET p.current_stock=0 WHERE ci.cart_ID=(SELECT ID FROM tb_carts WHERE user_ID=8);
-- 2- Creación de la orden de compra en tb_buyer_orders (fulfillment_status = 'Pending') y tbd_order_items
INSERT INTO tb_buyer_orders (seller_ID,subtotal,shipping_cost,fulfillment_status,status) SELECT MIN(ci.provider_ID),SUM(ci.quantity*p.current_price),0,'Pending',b'1' FROM tbd_carts_items ci JOIN tb_products p ON p.ID=ci.product_ID WHERE ci.cart_ID=(SELECT ID FROM tb_carts WHERE user_ID=8); 
SET @o5=LAST_INSERT_ID();
INSERT INTO tbd_order_items (seller_order_ID,product_ID,provider_ID,product_name,quantity,unit_price) SELECT @o5,ci.product_ID,ci.provider_ID,p.name,ci.quantity,p.current_price FROM tbd_carts_items ci JOIN tb_products p ON p.ID=ci.product_ID WHERE ci.cart_ID=(SELECT ID FROM tb_carts WHERE user_ID=8);
-- 3- Registro de domicilio de envío del hogar (address_label = 'Hogar') en tb_user_addresses y tbd_address_components
INSERT INTO tb_user_addresses (user_ID,address_label,recipient_name,recipient_phone,is_default,status) VALUES (@u5,'Hogar','Usuario Caso Cinco','5550000005',1,b'1'); 
SET @a5=LAST_INSERT_ID();
INSERT INTO tbd_address_components (address_ID,value,component_type) VALUES (@a5,'Calle Sur 55','street'),(@a5,'Reforma','neighborhood'),(@a5,'Puebla','city'),(@a5,'Puebla','state'),(@a5,'72000','postal_code'),(@a5,'MX','country');
-- 4- Registro de método de pago con cupón de regalo ('GIFT_COUPON') en tb_payment_methods y tbd_user_payment_methods, y registro del intento de pago en tb_payments
INSERT INTO tb_payment_methods (user_ID,name,description,status,created_by) VALUES (@u5,'Cupón regalo','GIFT_COUPON Caso 5',b'1',USER());
INSERT INTO tbd_user_payment_methods (user_ID,payment_method_type_ID,provider,provider_method_ref,label,last_four,status) VALUES (@u5,5,'Gift Coupon','GC00000000000005','Cupón Caso 5','0005',b'1'); SET @upm5=LAST_INSERT_ID();
INSERT INTO tb_payments (order_ID,user_payment_method_ID,amount,status,created_by) SELECT @o5,@upm5,subtotal+shipping_cost,b'1',USER() FROM tb_buyer_orders WHERE ID=@o5; SET @pay5=LAST_INSERT_ID();
-- 5- Orden marcada como no atendida por falta de inventario (UPDATE tb_buyer_orders SET status = b'0' e INSERT en tb_payment_transaction con status = b'0')
UPDATE tb_buyer_orders SET status=b'0' WHERE ID=@o5;
INSERT INTO tb_payment_transaction (payment_ID,transaction_ref,amount,status,created_by) SELECT @pay5,'TX-CASO5-RECHAZADA',amount,b'0',USER() FROM tb_payments WHERE ID=@pay5;
UPDATE tb_payments SET status=b'0' WHERE ID=@pay5;
-- 6- Cancelación de la orden (INSERT en tb_order_cancellations con motivo 'Falta de inventario', UPDATE tb_buyer_orders SET fulfillment_status = 'Canceled') y reasignación del cupón utilizado (UPDATE tbd_user_payment_methods SET status = b'1')
INSERT INTO tb_order_cancellations (order_ID,reason,status,created_by) VALUES (@o5,'Falta de inventario',b'1',USER());
UPDATE tb_buyer_orders SET fulfillment_status='Canceled' WHERE ID=@o5;
UPDATE tbd_user_payment_methods SET status=b'1' WHERE ID=@upm5;
