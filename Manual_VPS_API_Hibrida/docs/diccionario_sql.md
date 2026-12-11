# Diccionario de Datos SQL (PostgreSQL 15)

Base: db_40080 (migrada desde MySQL db_test_7b) / esquema public.
Se preservan tablas, relaciones e IDs; 	b_logs incluye campos de correlación API/SQL/Mongo.

## tb_buyer_orders
**FKs:** seller_ID -> tb_users.ID
| Columna | Tipo | Nulo | Default |
|---|---|---|---|
| ID | integer | NO |  |
| seller_ID | integer | NO |  |
| subtotal | numeric | NO | 0.00 |
| shipping_cost | numeric | NO | 0.00 |
| fulfillment_status | character varying | NO | 'Pending'::character varying |
| status | boolean | NO | true |
| creation_date | timestamp without time zone | NO | CURRENT_TIMESTAMP |
| last_update | timestamp without time zone | YES |  |

## tb_carts
**FKs:** user_ID -> tb_users.ID
| Columna | Tipo | Nulo | Default |
|---|---|---|---|
| ID | integer | NO |  |
| user_ID | integer | NO |  |
| status | boolean | YES | true |
| creation_date | timestamp without time zone | NO | CURRENT_TIMESTAMP |
| last_update | timestamp without time zone | YES |  |

## tb_logs
| Columna | Tipo | Nulo | Default |
|---|---|---|---|
| ID | integer | NO |  |
| table_name | character varying | NO |  |
| table_operation | character varying | YES | NULL::character varying |
| db_user | character varying | NO |  |
| operation_date | timestamp without time zone | NO | CURRENT_TIMESTAMP |
| table_description | text | NO |  |
| operation_status | boolean | YES | true |
| request_id | character varying | YES |  |
| actor_id | integer | YES |  |
| actor_role | character varying | YES |  |
| record_id | character varying | YES |  |
| ip | character varying | YES |  |
| endpoint | character varying | YES |  |
| http_status | integer | YES |  |
| before_data | jsonb | YES |  |
| after_data | jsonb | YES |  |
| outcome | character varying | YES |  |
| source | character varying | YES |  |

## tb_order_cancellations
**FKs:** order_ID -> tb_buyer_orders.ID
| Columna | Tipo | Nulo | Default |
|---|---|---|---|
| ID | integer | NO |  |
| order_ID | integer | NO |  |
| reason | text | YES |  |
| status | boolean | YES |  |
| creation_date | timestamp without time zone | YES |  |
| created_at | timestamp without time zone | YES | CURRENT_TIMESTAMP |
| created_by | character varying | YES | NULL::character varying |
| last_update | timestamp without time zone | YES |  |

## tb_payment_methods
**FKs:** user_ID -> tb_users.ID
| Columna | Tipo | Nulo | Default |
|---|---|---|---|
| ID | integer | NO |  |
| user_ID | integer | NO |  |
| name | character varying | YES | NULL::character varying |
| description | character varying | YES | NULL::character varying |
| status | boolean | YES |  |
| creation_date | timestamp without time zone | YES |  |
| created_at | timestamp without time zone | YES | CURRENT_TIMESTAMP |
| created_by | character varying | YES | NULL::character varying |
| last_update | timestamp without time zone | YES |  |

## tb_payment_transaction
**FKs:** payment_ID -> tb_payments.ID
| Columna | Tipo | Nulo | Default |
|---|---|---|---|
| ID | integer | NO |  |
| payment_ID | integer | NO |  |
| transaction_ref | character varying | YES | NULL::character varying |
| amount | numeric | YES | NULL::numeric |
| status | boolean | YES |  |
| creation_date | timestamp without time zone | YES |  |
| created_at | timestamp without time zone | YES | CURRENT_TIMESTAMP |
| created_by | character varying | YES | NULL::character varying |
| last_update | timestamp without time zone | YES |  |

## tb_payments
**FKs:** order_ID -> tb_buyer_orders.ID; user_payment_method_ID -> tbd_user_payment_methods.ID
| Columna | Tipo | Nulo | Default |
|---|---|---|---|
| ID | integer | NO |  |
| order_ID | integer | NO |  |
| user_payment_method_ID | bigint | YES |  |
| amount | numeric | YES | NULL::numeric |
| status | boolean | YES |  |
| creation_date | timestamp without time zone | YES |  |
| created_at | timestamp without time zone | YES | CURRENT_TIMESTAMP |
| created_by | character varying | YES | NULL::character varying |
| last_update | timestamp without time zone | YES |  |

## tb_people
**FKs:** user_ID -> tb_users.ID
| Columna | Tipo | Nulo | Default |
|---|---|---|---|
| person_ID | bigint | NO |  |
| user_ID | integer | YES |  |
| courtesy_title | character varying | YES | NULL::character varying |
| given_names | character varying | NO |  |
| family_names | character varying | NO |  |
| birth_date | date | YES |  |
| gender | character varying | NO | 'Prefiero no decirlo'::character varying |
| country_code | character | YES | NULL::bpchar |
| phone | character varying | YES | NULL::character varying |
| status | boolean | YES | true |
| creation_date | timestamp without time zone | YES | CURRENT_TIMESTAMP |
| last_update | timestamp without time zone | YES | CURRENT_TIMESTAMP |

## tb_products
| Columna | Tipo | Nulo | Default |
|---|---|---|---|
| ID | integer | NO |  |
| SKU | character varying | NO |  |
| name | character varying | NO |  |
| description | text | YES |  |
| current_price | numeric | NO | 0.00 |
| current_stock | integer | NO | 0 |
| status | boolean | YES | true |
| creation_date | timestamp without time zone | NO | CURRENT_TIMESTAMP |
| last_update | timestamp without time zone | NO | CURRENT_TIMESTAMP |

## tb_refunds
**FKs:** order_ID -> tb_buyer_orders.ID
| Columna | Tipo | Nulo | Default |
|---|---|---|---|
| ID | integer | NO |  |
| order_ID | integer | NO |  |
| reason | text | YES |  |
| amount | numeric | YES | NULL::numeric |
| status | boolean | YES |  |
| creation_date | timestamp without time zone | YES |  |
| created_at | timestamp without time zone | YES | CURRENT_TIMESTAMP |
| created_by | character varying | YES | NULL::character varying |
| last_update | timestamp without time zone | YES |  |

## tb_returns
**FKs:** order_ID -> tb_buyer_orders.ID
| Columna | Tipo | Nulo | Default |
|---|---|---|---|
| ID | integer | NO |  |
| order_ID | integer | NO |  |
| reason | text | YES |  |
| status | boolean | YES |  |
| creation_date | timestamp without time zone | YES |  |
| created_at | timestamp without time zone | YES | CURRENT_TIMESTAMP |
| created_by | character varying | YES | NULL::character varying |
| last_update | timestamp without time zone | YES |  |

## tb_shipments
**FKs:** address_ID -> tb_user_addresses.ID; order_ID -> tb_buyer_orders.ID
| Columna | Tipo | Nulo | Default |
|---|---|---|---|
| ID | integer | NO |  |
| order_ID | integer | NO |  |
| address_ID | bigint | YES |  |
| carrier | character varying | YES | NULL::character varying |
| tracking_number | character varying | YES | NULL::character varying |
| status | boolean | YES |  |
| creation_date | timestamp without time zone | YES |  |
| created_at | timestamp without time zone | YES | CURRENT_TIMESTAMP |
| created_by | character varying | YES | NULL::character varying |
| last_update | timestamp without time zone | YES |  |

## tb_user_addresses
**FKs:** user_ID -> tb_users.ID
| Columna | Tipo | Nulo | Default |
|---|---|---|---|
| ID | bigint | NO |  |
| user_ID | integer | NO |  |
| address_label | character varying | NO |  |
| recipient_name | character varying | YES | NULL::character varying |
| recipient_phone | character varying | YES | NULL::character varying |
| delivery_instructions | character varying | YES | NULL::character varying |
| latitude | numeric | YES | NULL::numeric |
| longitude | numeric | YES | NULL::numeric |
| is_default | boolean | NO | false |
| status | boolean | NO | true |
| creation_date | timestamp without time zone | NO | CURRENT_TIMESTAMP |
| last_update | timestamp without time zone | YES |  |

## tb_users
| Columna | Tipo | Nulo | Default |
|---|---|---|---|
| ID | integer | NO |  |
| email | character varying | NO |  |
| nick | character varying | NO |  |
| password | character varying | NO |  |
| creation_date | timestamp without time zone | NO | CURRENT_TIMESTAMP |
| last_update | timestamp without time zone | YES |  |
| last_login | timestamp without time zone | YES |  |
| status | boolean | YES | true |

## tbc_categories
**FKs:** sup_id_category -> tbc_categories.ID
| Columna | Tipo | Nulo | Default |
|---|---|---|---|
| ID | integer | NO |  |
| name | character varying | NO |  |
| description | text | YES |  |
| sup_id_category | integer | YES |  |
| status | boolean | NO | true |
| creation_date | timestamp without time zone | NO | CURRENT_TIMESTAMP |
| last_update | timestamp without time zone | NO | CURRENT_TIMESTAMP |

## tbc_payment_methods_types
| Columna | Tipo | Nulo | Default |
|---|---|---|---|
| ID | integer | NO |  |
| code | character varying | NO |  |
| description | text | NO |  |
| status | boolean | NO | true |
| creation_date | timestamp without time zone | NO | CURRENT_TIMESTAMP |
| last_update | timestamp without time zone | YES | CURRENT_TIMESTAMP |

## tbd_address_components
**FKs:** address_ID -> tb_user_addresses.ID; address_ID -> tbd_address_components.ID; address_ID -> tbd_address_components.address_ID; address_sup_ID -> tbd_address_components.ID; address_sup_ID -> tbd_address_components.address_ID
| Columna | Tipo | Nulo | Default |
|---|---|---|---|
| ID | bigint | NO |  |
| address_ID | bigint | NO |  |
| value | character varying | NO |  |
| component_type | character varying | NO |  |
| status | boolean | NO | true |
| address_sup_ID | bigint | YES |  |
| creation_date | timestamp without time zone | NO | CURRENT_TIMESTAMP |
| last_update | timestamp without time zone | YES |  |

## tbd_cancellation_items
**FKs:** cancellation_ID -> tb_order_cancellations.ID; product_ID -> tb_products.ID
| Columna | Tipo | Nulo | Default |
|---|---|---|---|
| cancellation_ID | integer | NO |  |
| product_ID | integer | NO |  |
| quantity | integer | YES |  |
| creation_date | timestamp without time zone | YES |  |
| created_at | timestamp without time zone | YES | CURRENT_TIMESTAMP |
| created_by | character varying | YES | NULL::character varying |
| last_update | timestamp without time zone | YES |  |

## tbd_carts_items
**FKs:** cart_ID -> tb_carts.ID; product_ID -> tbd_products_users_providers.user_ID; product_ID -> tbd_products_users_providers.product_ID; provider_ID -> tbd_products_users_providers.user_ID; provider_ID -> tbd_products_users_providers.product_ID
| Columna | Tipo | Nulo | Default |
|---|---|---|---|
| cart_ID | integer | NO |  |
| provider_ID | integer | NO |  |
| product_ID | integer | NO |  |
| quantity | integer | NO | 1 |
| creation_date | timestamp without time zone | NO | CURRENT_TIMESTAMP |

## tbd_order_items
**FKs:** product_ID -> tbd_products_users_providers.product_ID; product_ID -> tbd_products_users_providers.user_ID; provider_ID -> tbd_products_users_providers.product_ID; provider_ID -> tbd_products_users_providers.user_ID; seller_order_ID -> tb_buyer_orders.ID
| Columna | Tipo | Nulo | Default |
|---|---|---|---|
| ID | integer | NO |  |
| seller_order_ID | integer | NO |  |
| product_ID | integer | NO |  |
| provider_ID | integer | NO |  |
| product_name | character varying | NO |  |
| quantity | integer | NO |  |
| unit_price | numeric | NO |  |
| subtotal | numeric | YES |  |
| creation_date | timestamp without time zone | NO | CURRENT_TIMESTAMP |

## tbd_products_categorias
**FKs:** category_ID -> tbc_categories.ID; product_ID -> tb_products.ID
| Columna | Tipo | Nulo | Default |
|---|---|---|---|
| product_ID | integer | NO |  |
| category_ID | integer | NO |  |
| status | boolean | NO | true |
| creation_date | timestamp without time zone | NO | CURRENT_TIMESTAMP |
| last_update | timestamp without time zone | NO | CURRENT_TIMESTAMP |

## tbd_products_users_providers
**FKs:** product_ID -> tb_products.ID; user_ID -> tb_users.ID
| Columna | Tipo | Nulo | Default |
|---|---|---|---|
| user_ID | integer | NO |  |
| product_ID | integer | NO |  |
| type_ownership | character varying | YES | NULL::character varying |
| status | boolean | NO | true |
| avalaible_date | timestamp without time zone | NO |  |
| creation_date | timestamp without time zone | NO | CURRENT_TIMESTAMP |
| last_update | timestamp without time zone | NO | CURRENT_TIMESTAMP |

## tbd_return_items
**FKs:** product_ID -> tb_products.ID; return_ID -> tb_returns.ID
| Columna | Tipo | Nulo | Default |
|---|---|---|---|
| return_ID | integer | NO |  |
| product_ID | integer | NO |  |
| quantity | integer | YES |  |
| creation_date | timestamp without time zone | YES |  |
| created_at | timestamp without time zone | YES | CURRENT_TIMESTAMP |
| created_by | character varying | YES | NULL::character varying |
| last_update | timestamp without time zone | YES |  |

## tbd_user_payment_methods
**FKs:** payment_method_type_ID -> tbc_payment_methods_types.ID; user_ID -> tb_users.ID
| Columna | Tipo | Nulo | Default |
|---|---|---|---|
| ID | bigint | NO |  |
| user_ID | integer | NO |  |
| payment_method_type_ID | integer | NO |  |
| provider | character varying | NO |  |
| provider_method_ref | character varying | NO |  |
| label | character varying | YES | NULL::character varying |
| last_four | character | YES | NULL::bpchar |
| is_default | boolean | NO | false |
| status | boolean | NO | true |
| creation_date | timestamp without time zone | NO | CURRENT_TIMESTAMP |
| last_update | timestamp without time zone | YES |  |

## tbd_users_wishlist_products
**FKs:** product_ID -> tb_products.ID; user_ID -> tb_users.ID
| Columna | Tipo | Nulo | Default |
|---|---|---|---|
| user_ID | integer | NO |  |
| product_ID | integer | NO |  |
| status | boolean | NO | true |
| creation_date | timestamp without time zone | NO | CURRENT_TIMESTAMP |
| last_update | timestamp without time zone | NO | CURRENT_TIMESTAMP |
