module.exports = {
  "openapi": "3.0.3",
  "info": {
    "title": "UTXJ E-commerce Hybrid API - Proyecto Integrador (Guia de Video)",
    "version": "1.0.0",
    "description": "API REST hibrida PostgreSQL + MongoDB. Flujo demo ejecutable 100% desde Swagger UI. Roles: superadmin, admin, support, seller, buyer, common_user, user_not_registered. Credenciales de prueba: test_superadmin@utxj.test / Test1234!, test_admin@utxj.test / Test1234!, test_support@utxj.test / Test1234!, test_seller@utxj.test / Test1234!, test_buyer@utxj.test / Test1234!, test_common@utxj.test / Test1234!. Header X-Client-App: web|mobile."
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
        "summary": "Login (obtiene JWT)",
        "security": [],
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "type": "object",
                "required": [
                  "password"
                ],
                "properties": {
                  "email": {
                    "type": "string",
                    "format": "email"
                  },
                  "nick": {
                    "type": "string"
                  },
                  "password": {
                    "type": "string"
                  }
                }
              },
              "example": {
                "email": "test_superadmin@utxj.test",
                "password": "Test1234!"
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "JWT"
          },
          "401": {
            "description": "Credenciales invalidas"
          }
        },
        "tags": [
          "01 Auth & Users"
        ]
      }
    },
    "/api/v1/auth/register": {
      "post": {
        "summary": "Actividad 04 - Registro de nuevo usuario (atomico)",
        "security": [],
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "type": "object",
                "required": [
                  "email",
                  "nick",
                  "password"
                ],
                "properties": {
                  "email": {
                    "type": "string",
                    "format": "email",
                    "example": "nuevo.demo@utxj.test"
                  },
                  "nick": {
                    "type": "string",
                    "example": "nuevodemo"
                  },
                  "password": {
                    "type": "string",
                    "example": "Test1234!"
                  },
                  "given_names": {
                    "type": "string",
                    "example": "Nuevo"
                  },
                  "family_names": {
                    "type": "string",
                    "example": "Demo"
                  },
                  "courtesy_title": {
                    "type": "string",
                    "nullable": true,
                    "example": "Sr."
                  },
                  "birth_date": {
                    "type": "string",
                    "nullable": true,
                    "example": "2000-01-15"
                  },
                  "gender": {
                    "type": "string",
                    "enum": [
                      "Hombre",
                      "Mujer",
                      "Prefiero no decirlo"
                    ],
                    "example": "Hombre"
                  },
                  "country_code": {
                    "type": "string",
                    "nullable": true,
                    "example": "MX",
                    "description": "Nacionalidad ISO 3166-1 alpha-2 (2 letras)"
                  },
                  "phone": {
                    "type": "string",
                    "nullable": true,
                    "example": "7640000001"
                  }
                }
              },
              "example": {
                "email": "nuevo.demo@utxj.test",
                "nick": "nuevodemo",
                "password": "Test1234!",
                "given_names": "Nuevo",
                "family_names": "Demo",
                "courtesy_title": "Sr.",
                "birth_date": "2000-01-15",
                "gender": "Hombre",
                "country_code": "MX",
                "phone": "7640000001"
              }
            }
          }
        },
        "responses": {
          "201": {
            "description": "Usuario creado (tb_users + tb_people) con rol common_user"
          },
          "409": {
            "description": "Email o nick ya existe"
          },
          "422": {
            "description": "Datos invalidos"
          }
        },
        "description": "Endpoint publico (rol inicial user_not_registered). Crea en una sola transaccion: tb_users (credenciales) + tb_people (datos personales), asigna rol inicial common_user y vincula ambos por user_ID. Devuelve JWT.",
        "tags": [
          "01 Auth & Users"
        ]
      }
    },
    "/api/v1/auth/me": {
      "get": {
        "summary": "Perfil del usuario autenticado (rol actual)",
        "responses": {
          "200": {
            "description": "OK"
          },
          "401": {
            "description": "No auth"
          }
        },
        "tags": [
          "01 Auth & Users"
        ]
      }
    },
    "/api/v1/users": {
      "get": {
        "summary": "Listar usuarios",
        "parameters": [
          {
            "name": "page",
            "in": "query",
            "required": false,
            "schema": {
              "type": "integer",
              "minimum": 1,
              "default": 1
            }
          },
          {
            "name": "limit",
            "in": "query",
            "required": false,
            "schema": {
              "type": "integer",
              "minimum": 1,
              "maximum": 100,
              "default": 20
            }
          }
        ],
        "responses": {
          "200": {
            "description": "OK"
          }
        }
      },
      "post": {
        "summary": "Crear usuario",
        "requestBody": {
          "required": false,
          "content": {
            "application/json": {
              "schema": {
                "type": "object",
                "additionalProperties": true,
                "example": {}
              }
            }
          }
        },
        "responses": {
          "201": {
            "description": "Creado"
          }
        }
      }
    },
    "/api/v1/users/{id}": {
      "get": {
        "summary": "Obtener usuario",
        "responses": {
          "200": {
            "description": "OK"
          },
          "404": {
            "description": "No encontrado"
          }
        },
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "integer"
            },
            "description": "Parametro de ruta id"
          }
        ]
      },
      "patch": {
        "summary": "Actualizar usuario",
        "requestBody": {
          "required": false,
          "content": {
            "application/json": {
              "schema": {
                "type": "object",
                "additionalProperties": true,
                "example": {}
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "OK"
          }
        },
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "integer"
            },
            "description": "Parametro de ruta id"
          }
        ]
      },
      "delete": {
        "summary": "Eliminar usuario",
        "responses": {
          "200": {
            "description": "Eliminado"
          }
        },
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "integer"
            },
            "description": "Parametro de ruta id"
          }
        ]
      }
    },
    "/api/v1/products": {
      "get": {
        "summary": "Listar productos del catalogo",
        "security": [],
        "parameters": [
          {
            "name": "page",
            "in": "query",
            "required": false,
            "schema": {
              "type": "integer",
              "minimum": 1,
              "default": 1
            }
          },
          {
            "name": "limit",
            "in": "query",
            "required": false,
            "schema": {
              "type": "integer",
              "minimum": 1,
              "maximum": 100,
              "default": 20
            }
          },
          {
            "name": "categoria",
            "in": "query",
            "required": false,
            "schema": {
              "type": "string"
            }
          },
          {
            "name": "q",
            "in": "query",
            "required": false,
            "schema": {
              "type": "string"
            }
          },
          {
            "name": "min",
            "in": "query",
            "required": false,
            "schema": {
              "type": "number"
            }
          },
          {
            "name": "max",
            "in": "query",
            "required": false,
            "schema": {
              "type": "number"
            }
          },
          {
            "name": "vendedor",
            "in": "query",
            "required": false,
            "schema": {
              "type": "integer"
            }
          }
        ],
        "responses": {
          "200": {
            "description": "OK"
          }
        },
        "tags": [
          "02 Products"
        ]
      },
      "post": {
        "summary": "Crear producto",
        "requestBody": {
          "required": false,
          "content": {
            "application/json": {
              "schema": {
                "type": "object",
                "additionalProperties": true,
                "example": {}
              }
            }
          }
        },
        "responses": {
          "201": {
            "description": "Creado"
          }
        }
      }
    },
    "/api/v1/products/{id}": {
      "get": {
        "summary": "Detalle de producto",
        "security": [],
        "responses": {
          "200": {
            "description": "OK"
          },
          "404": {
            "description": "No encontrado"
          }
        },
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "integer"
            },
            "description": "Parametro de ruta id"
          }
        ],
        "tags": [
          "02 Products"
        ]
      },
      "patch": {
        "summary": "Actualizar producto",
        "requestBody": {
          "required": false,
          "content": {
            "application/json": {
              "schema": {
                "type": "object",
                "additionalProperties": true,
                "example": {}
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "OK"
          }
        },
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "integer"
            },
            "description": "Parametro de ruta id"
          }
        ]
      },
      "delete": {
        "summary": "Eliminar producto",
        "responses": {
          "200": {
            "description": "Eliminado"
          }
        },
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "integer"
            },
            "description": "Parametro de ruta id"
          }
        ]
      }
    },
    "/api/v1/categories": {
      "get": {
        "summary": "Listar categorias",
        "security": [],
        "parameters": [
          {
            "name": "page",
            "in": "query",
            "required": false,
            "schema": {
              "type": "integer",
              "minimum": 1,
              "default": 1
            }
          },
          {
            "name": "limit",
            "in": "query",
            "required": false,
            "schema": {
              "type": "integer",
              "minimum": 1,
              "maximum": 100,
              "default": 20
            }
          }
        ],
        "responses": {
          "200": {
            "description": "OK"
          }
        }
      },
      "post": {
        "summary": "Crear categoria",
        "requestBody": {
          "required": false,
          "content": {
            "application/json": {
              "schema": {
                "type": "object",
                "additionalProperties": true,
                "example": {}
              }
            }
          }
        },
        "responses": {
          "201": {
            "description": "Creado"
          }
        }
      }
    },
    "/api/v1/categories/{id}": {
      "get": {
        "summary": "Obtener categoria",
        "security": [],
        "responses": {
          "200": {
            "description": "OK"
          }
        },
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "integer"
            },
            "description": "Parametro de ruta id"
          }
        ]
      },
      "patch": {
        "summary": "Actualizar",
        "requestBody": {
          "required": false,
          "content": {
            "application/json": {
              "schema": {
                "type": "object",
                "additionalProperties": true,
                "example": {}
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "OK"
          }
        },
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "integer"
            },
            "description": "Parametro de ruta id"
          }
        ]
      },
      "delete": {
        "summary": "Eliminar",
        "responses": {
          "200": {
            "description": "Eliminado"
          }
        },
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "integer"
            },
            "description": "Parametro de ruta id"
          }
        ]
      }
    },
    "/api/v1/carts": {
      "get": {
        "summary": "Listar carritos",
        "parameters": [
          {
            "name": "page",
            "in": "query",
            "required": false,
            "schema": {
              "type": "integer",
              "minimum": 1,
              "default": 1
            }
          },
          {
            "name": "limit",
            "in": "query",
            "required": false,
            "schema": {
              "type": "integer",
              "minimum": 1,
              "maximum": 100,
              "default": 20
            }
          }
        ],
        "responses": {
          "200": {
            "description": "OK"
          }
        },
        "tags": [
          "03 Carts"
        ]
      },
      "post": {
        "summary": "Actividad 05 - Crear carrito con 2 productos (una sola peticion)",
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "type": "object",
                "properties": {
                  "user_ID": {
                    "type": "integer",
                    "example": 1,
                    "description": "Opcional; admin puede crear para otro usuario"
                  },
                  "status": {
                    "type": "boolean",
                    "default": true
                  },
                  "items": {
                    "type": "array",
                    "minItems": 2,
                    "description": "Productos a agregar en la misma peticion",
                    "items": {
                      "type": "object",
                      "required": [
                        "product_ID",
                        "quantity"
                      ],
                      "properties": {
                        "product_ID": {
                          "type": "integer",
                          "example": 1
                        },
                        "quantity": {
                          "type": "integer",
                          "minimum": 1,
                          "example": 2
                        }
                      }
                    }
                  }
                }
              },
              "example": {
                "items": [
                  {
                    "product_ID": 1,
                    "quantity": 2
                  },
                  {
                    "product_ID": 2,
                    "quantity": 1
                  }
                ]
              }
            }
          }
        },
        "responses": {
          "201": {
            "description": "Carrito creado con items"
          },
          "401": {
            "description": "No autenticado"
          },
          "403": {
            "description": "Sin permisos"
          },
          "422": {
            "description": "Datos invalidos"
          }
        },
        "description": "Crea carrito (tb_carts) para el usuario autenticado e incorpora 2+ productos existentes del catalogo con cantidades (tbd_carts_items) en la misma peticion. Idempotente por usuario.",
        "tags": [
          "03 Carts"
        ]
      }
    },
    "/api/v1/carts/{id}": {
      "get": {
        "summary": "Ver carrito con items",
        "responses": {
          "200": {
            "description": "OK"
          }
        },
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "integer"
            },
            "description": "Parametro de ruta id"
          }
        ],
        "tags": [
          "03 Carts"
        ]
      },
      "patch": {
        "summary": "Actualizar",
        "requestBody": {
          "required": false,
          "content": {
            "application/json": {
              "schema": {
                "type": "object",
                "additionalProperties": true,
                "example": {}
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "OK"
          }
        },
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "integer"
            },
            "description": "Parametro de ruta id"
          }
        ]
      },
      "delete": {
        "summary": "Eliminar",
        "responses": {
          "200": {
            "description": "Eliminado"
          }
        },
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "integer"
            },
            "description": "Parametro de ruta id"
          }
        ]
      }
    },
    "/api/v1/carts/{id}/items": {
      "get": {
        "summary": "Items del carrito",
        "responses": {
          "200": {
            "description": "OK"
          }
        },
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "integer"
            },
            "description": "Parametro de ruta id"
          }
        ]
      },
      "post": {
        "summary": "Agregar item al carrito (alternativa paso a paso)",
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "type": "object",
                "required": [
                  "product_ID",
                  "quantity"
                ],
                "properties": {
                  "product_ID": {
                    "type": "integer",
                    "example": 1
                  },
                  "quantity": {
                    "type": "integer",
                    "minimum": 1,
                    "example": 1
                  }
                }
              },
              "example": {
                "product_ID": 1,
                "quantity": 1
              }
            }
          }
        },
        "responses": {
          "201": {
            "description": "Item agregado"
          }
        },
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "integer"
            },
            "description": "Parametro de ruta id"
          }
        ],
        "description": "Agrega un producto al carrito. Si ya existe el mismo producto, suma la cantidad (ON CONFLICT DO UPDATE).",
        "tags": [
          "03 Carts"
        ]
      }
    },
    "/api/v1/carts/{id}/items/{productId}": {
      "patch": {
        "summary": "Actualizar item",
        "requestBody": {
          "required": false,
          "content": {
            "application/json": {
              "schema": {
                "type": "object",
                "additionalProperties": true,
                "example": {}
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "OK"
          }
        },
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "integer"
            },
            "description": "Parametro de ruta id"
          },
          {
            "name": "productId",
            "in": "path",
            "required": true,
            "schema": {
              "type": "integer"
            },
            "description": "ID de producto"
          }
        ]
      },
      "delete": {
        "summary": "Eliminar item (query provider_ID)",
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "integer"
            },
            "description": "Parametro de ruta id"
          },
          {
            "name": "productId",
            "in": "path",
            "required": true,
            "schema": {
              "type": "integer"
            },
            "description": "ID de producto"
          },
          {
            "name": "provider_ID",
            "in": "query",
            "required": true,
            "schema": {
              "type": "integer"
            }
          }
        ],
        "responses": {
          "200": {
            "description": "Eliminado"
          }
        }
      }
    },
    "/api/v1/orders": {
      "get": {
        "summary": "Listar ordenes",
        "parameters": [
          {
            "name": "page",
            "in": "query",
            "required": false,
            "schema": {
              "type": "integer",
              "minimum": 1,
              "default": 1
            }
          },
          {
            "name": "limit",
            "in": "query",
            "required": false,
            "schema": {
              "type": "integer",
              "minimum": 1,
              "maximum": 100,
              "default": 20
            }
          }
        ],
        "responses": {
          "200": {
            "description": "OK"
          }
        },
        "tags": [
          "05 Orders"
        ]
      },
      "post": {
        "summary": "Actividad 09 - Convertir carrito en orden de compra",
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "type": "object",
                "properties": {
                  "cart_id": {
                    "type": "integer",
                    "example": 1
                  },
                  "user_id": {
                    "type": "integer",
                    "example": 1
                  },
                  "shipping_cost": {
                    "type": "number",
                    "example": 99
                  },
                  "items": {
                    "type": "array",
                    "items": {
                      "type": "object",
                      "required": [
                        "product_ID",
                        "quantity"
                      ],
                      "properties": {
                        "product_ID": {
                          "type": "integer"
                        },
                        "quantity": {
                          "type": "integer",
                          "minimum": 1
                        }
                      }
                    }
                  }
                }
              },
              "examples": {
                "desde_carrito": {
                  "summary": "Desde carrito (recomendado)",
                  "value": {
                    "user_id": 1,
                    "cart_id": 1,
                    "shipping_cost": 99
                  }
                },
                "items_directos": {
                  "summary": "Items directos",
                  "value": {
                    "user_id": 1,
                    "items": [
                      {
                        "product_ID": 1,
                        "quantity": 2
                      },
                      {
                        "product_ID": 2,
                        "quantity": 1
                      }
                    ],
                    "shipping_cost": 99
                  }
                }
              }
            }
          }
        },
        "responses": {
          "201": {
            "description": "Orden creada (tb_buyer_orders + tbd_order_items)"
          },
          "409": {
            "description": "Inventario insuficiente"
          }
        },
        "description": "Convierte carrito pagado en orden de compra. Crea tb_buyer_orders y tbd_order_items con productos, cantidades, importes calculados y FKs integras. Acepta cart_id (recomendado) o items[].",
        "tags": [
          "05 Orders"
        ]
      }
    },
    "/api/v1/orders/{id}": {
      "get": {
        "summary": "Detalle de orden con items",
        "responses": {
          "200": {
            "description": "OK"
          }
        },
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "integer"
            },
            "description": "Parametro de ruta id"
          }
        ],
        "tags": [
          "05 Orders"
        ]
      }
    },
    "/api/v1/orders/{id}/status": {
      "patch": {
        "summary": "Actualizar estado de orden",
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "type": "object",
                "required": [
                  "fulfillment_status"
                ],
                "properties": {
                  "fulfillment_status": {
                    "type": "string",
                    "example": "Attended",
                    "description": "Attended, Pending, Preparing, Sent, Delivered, Canceled, Returned"
                  },
                  "status": {
                    "type": "boolean"
                  }
                }
              },
              "example": {
                "fulfillment_status": "Attended"
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "OK"
          },
          "401": {
            "description": "Token faltante o invalido"
          },
          "403": {
            "description": "Sin permisos para la accion"
          },
          "422": {
            "description": "Datos invalidos (validacion Zod)"
          }
        },
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "integer"
            },
            "description": "Parametro de ruta id"
          }
        ],
        "description": "Actualiza el estado de atencion del pedido. Valores aceptados: Pending, Accepted/Atendida, Preparing, Sent, Delivered, Canceled, Returned.",
        "tags": [
          "05 Orders"
        ]
      }
    },
    "/api/v1/payments": {
      "get": {
        "summary": "Listar pagos",
        "parameters": [
          {
            "name": "page",
            "in": "query",
            "required": false,
            "schema": {
              "type": "integer",
              "minimum": 1,
              "default": 1
            }
          },
          {
            "name": "limit",
            "in": "query",
            "required": false,
            "schema": {
              "type": "integer",
              "minimum": 1,
              "maximum": 100,
              "default": 20
            }
          }
        ],
        "responses": {
          "200": {
            "description": "OK"
          }
        },
        "tags": [
          "04 Payment Methods & Transactions"
        ]
      },
      "post": {
        "summary": "Actividad 07 - Realizar pago (estado inicial pendiente)",
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "type": "object",
                "properties": {
                  "cart_id": {
                    "type": "integer",
                    "example": 1,
                    "description": "Carrito a pagar (flujo guia)"
                  },
                  "order_ID": {
                    "type": "integer",
                    "example": 1,
                    "description": "Orden (flujo legado/compatibilidad)"
                  },
                  "user_payment_method_ID": {
                    "type": "integer",
                    "example": 1
                  },
                  "amount": {
                    "type": "number",
                    "example": 999.99
                  },
                  "payment_type": {
                    "type": "string",
                    "enum": [
                      "single",
                      "installment",
                      "cash",
                      "spei",
                      "gift_coupon",
                      "debit",
                      "credit"
                    ],
                    "example": "single"
                  }
                }
              },
              "example": {
                "cart_id": 1,
                "user_payment_method_ID": 1,
                "payment_type": "single"
              }
            }
          }
        },
        "responses": {
          "201": {
            "description": "Pago creado en estado pendiente de autorizacion"
          }
        },
        "description": "Genera pago vinculado a carrito y metodo de pago. Guarda registro inicial en tb_payment_transaction con estado Pendiente de autorizacion. (Compatibilidad: tambien acepta order_ID para flujo legado).",
        "tags": [
          "04 Payment Methods & Transactions"
        ]
      }
    },
    "/api/v1/payments/{id}": {
      "get": {
        "summary": "Detalle de pago con transacciones",
        "responses": {
          "200": {
            "description": "OK"
          }
        },
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "integer"
            },
            "description": "Parametro de ruta id"
          }
        ],
        "tags": [
          "04 Payment Methods & Transactions"
        ]
      },
      "patch": {
        "summary": "Actualizar",
        "requestBody": {
          "required": false,
          "content": {
            "application/json": {
              "schema": {
                "type": "object",
                "additionalProperties": true,
                "example": {}
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "OK"
          }
        },
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "integer"
            },
            "description": "Parametro de ruta id"
          }
        ]
      },
      "delete": {
        "summary": "Eliminar",
        "responses": {
          "200": {
            "description": "Eliminado"
          }
        },
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "integer"
            },
            "description": "Parametro de ruta id"
          }
        ]
      }
    },
    "/api/v1/payment-methods": {
      "get": {
        "summary": "Listar metodos de pago",
        "parameters": [
          {
            "name": "page",
            "in": "query",
            "required": false,
            "schema": {
              "type": "integer",
              "minimum": 1,
              "default": 1
            }
          },
          {
            "name": "limit",
            "in": "query",
            "required": false,
            "schema": {
              "type": "integer",
              "minimum": 1,
              "maximum": 100,
              "default": 20
            }
          }
        ],
        "responses": {
          "200": {
            "description": "OK"
          }
        },
        "tags": [
          "04 Payment Methods & Transactions"
        ]
      },
      "post": {
        "summary": "Actividad 06 - Registrar metodo de pago simulado",
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "type": "object",
                "properties": {
                  "user_ID": {
                    "type": "integer",
                    "description": "Opcional (por defecto usuario autenticado)"
                  },
                  "type_code": {
                    "type": "string",
                    "enum": [
                      "DEBIT_CARD",
                      "CREDIT_CARD",
                      "DIGITAL_SPIN",
                      "SPEI",
                      "CASH",
                      "GIFT_COUPON"
                    ],
                    "example": "DEBIT_CARD"
                  },
                  "label": {
                    "type": "string",
                    "example": "Tarjeta Debito Personal"
                  },
                  "card_number": {
                    "type": "string",
                    "example": "4111111111111111"
                  },
                  "provider": {
                    "type": "string",
                    "example": "VISA"
                  },
                  "is_default": {
                    "type": "boolean",
                    "example": true
                  }
                }
              },
              "example": {
                "type_code": "DEBIT_CARD",
                "label": "Tarjeta Debito Personal",
                "card_number": "4111111111111111",
                "provider": "VISA",
                "is_default": true
              }
            }
          }
        },
        "responses": {
          "201": {
            "description": "Metodo de pago creado y vinculado al usuario"
          }
        },
        "description": "Registra metodo de pago (ej. tarjeta 16 digitos) asociado al usuario y persiste la relacion en tbd_user_payment_methods.",
        "tags": [
          "04 Payment Methods & Transactions"
        ]
      }
    },
    "/api/v1/payment-methods/{id}": {
      "get": {
        "summary": "Detalle",
        "responses": {
          "200": {
            "description": "OK"
          }
        },
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "integer"
            },
            "description": "Parametro de ruta id"
          }
        ]
      },
      "patch": {
        "summary": "Actualizar",
        "requestBody": {
          "required": false,
          "content": {
            "application/json": {
              "schema": {
                "type": "object",
                "additionalProperties": true,
                "example": {}
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "OK"
          }
        },
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "integer"
            },
            "description": "Parametro de ruta id"
          }
        ]
      },
      "delete": {
        "summary": "Eliminar",
        "responses": {
          "200": {
            "description": "Eliminado"
          }
        },
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "integer"
            },
            "description": "Parametro de ruta id"
          }
        ]
      }
    },
    "/api/v1/shipments": {
      "get": {
        "summary": "Listar envios",
        "parameters": [
          {
            "name": "page",
            "in": "query",
            "required": false,
            "schema": {
              "type": "integer",
              "minimum": 1,
              "default": 1
            }
          },
          {
            "name": "limit",
            "in": "query",
            "required": false,
            "schema": {
              "type": "integer",
              "minimum": 1,
              "maximum": 100,
              "default": 20
            }
          }
        ],
        "responses": {
          "200": {
            "description": "OK"
          }
        },
        "tags": [
          "06 Shipments (Hybrid)"
        ]
      },
      "post": {
        "summary": "Actividad 10 - Crear envio hibrido SQL + NoSQL",
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "type": "object",
                "required": [
                  "order_ID"
                ],
                "properties": {
                  "order_ID": {
                    "type": "integer",
                    "example": 1
                  },
                  "address_ID": {
                    "type": "integer",
                    "nullable": true,
                    "example": 1
                  },
                  "carrier": {
                    "type": "string",
                    "example": "DHL"
                  },
                  "delivery_type": {
                    "type": "string",
                    "enum": [
                      "home",
                      "pickup_point",
                      "reshipment"
                    ],
                    "example": "home"
                  },
                  "delivered": {
                    "type": "boolean",
                    "example": false
                  },
                  "delivery_notes": {
                    "type": "string",
                    "example": "Envio creado para demo"
                  }
                }
              },
              "example": {
                "order_ID": 1,
                "address_ID": 1,
                "carrier": "DHL",
                "delivery_type": "home",
                "delivered": false,
                "delivery_notes": "Envio creado para demo"
              }
            }
          }
        },
        "responses": {
          "201": {
            "description": "Envio creado en PostgreSQL y MongoDB con correlacion"
          }
        },
        "description": "Persiste envio en PostgreSQL (tb_shipments) y simultaneamente en MongoDB (col_shipment_tracking) con identificador correlacionado (tracking_number / id_shipment_sql).",
        "tags": [
          "06 Shipments (Hybrid)"
        ]
      }
    },
    "/api/v1/shipments/{id}": {
      "get": {
        "summary": "Detalle de envio (SQL + tracking Mongo)",
        "responses": {
          "200": {
            "description": "OK"
          }
        },
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "integer"
            },
            "description": "Parametro de ruta id"
          }
        ],
        "tags": [
          "06 Shipments (Hybrid)"
        ]
      },
      "patch": {
        "summary": "Actualizar",
        "requestBody": {
          "required": false,
          "content": {
            "application/json": {
              "schema": {
                "type": "object",
                "additionalProperties": true,
                "example": {}
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "OK"
          }
        },
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "integer"
            },
            "description": "Parametro de ruta id"
          }
        ]
      },
      "delete": {
        "summary": "Eliminar",
        "responses": {
          "200": {
            "description": "Eliminado"
          }
        },
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "integer"
            },
            "description": "Parametro de ruta id"
          }
        ]
      }
    },
    "/api/v1/cancellations": {
      "get": {
        "summary": "Listar cancelaciones",
        "parameters": [
          {
            "name": "page",
            "in": "query",
            "required": false,
            "schema": {
              "type": "integer",
              "minimum": 1,
              "default": 1
            }
          },
          {
            "name": "limit",
            "in": "query",
            "required": false,
            "schema": {
              "type": "integer",
              "minimum": 1,
              "maximum": 100,
              "default": 20
            }
          }
        ],
        "responses": {
          "200": {
            "description": "OK"
          }
        }
      },
      "post": {
        "summary": "Crear",
        "requestBody": {
          "required": false,
          "content": {
            "application/json": {
              "schema": {
                "type": "object",
                "additionalProperties": true,
                "example": {}
              }
            }
          }
        },
        "responses": {
          "201": {
            "description": "Creado"
          }
        }
      }
    },
    "/api/v1/cancellations/{id}": {
      "get": {
        "summary": "Detalle",
        "responses": {
          "200": {
            "description": "OK"
          }
        },
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "integer"
            },
            "description": "Parametro de ruta id"
          }
        ]
      },
      "patch": {
        "summary": "Actualizar",
        "requestBody": {
          "required": false,
          "content": {
            "application/json": {
              "schema": {
                "type": "object",
                "additionalProperties": true,
                "example": {}
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "OK"
          }
        },
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "integer"
            },
            "description": "Parametro de ruta id"
          }
        ]
      },
      "delete": {
        "summary": "Eliminar",
        "responses": {
          "200": {
            "description": "Eliminado"
          }
        },
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "integer"
            },
            "description": "Parametro de ruta id"
          }
        ]
      }
    },
    "/api/v1/catalog": {
      "get": {
        "summary": "Lista recursos (25 tablas)",
        "security": [],
        "responses": {
          "200": {
            "description": "OK"
          }
        }
      }
    },
    "/api/v1/catalog/{table}": {
      "get": {
        "summary": "Listar registros de tabla (cobertura 25)",
        "parameters": [
          {
            "name": "table",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            },
            "description": "Nombre de tabla/vista permitida (ver /api/v1/catalog)"
          },
          {
            "name": "page",
            "in": "query",
            "required": false,
            "schema": {
              "type": "integer",
              "minimum": 1,
              "default": 1
            }
          },
          {
            "name": "limit",
            "in": "query",
            "required": false,
            "schema": {
              "type": "integer",
              "minimum": 1,
              "maximum": 100,
              "default": 20
            }
          }
        ],
        "responses": {
          "200": {
            "description": "OK"
          }
        }
      },
      "post": {
        "summary": "Insertar registro",
        "requestBody": {
          "required": false,
          "content": {
            "application/json": {
              "schema": {
                "type": "object",
                "additionalProperties": true,
                "example": {}
              }
            }
          }
        },
        "responses": {
          "201": {
            "description": "Creado"
          }
        },
        "parameters": [
          {
            "name": "table",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            },
            "description": "Nombre de tabla/vista permitida (ver /api/v1/catalog)"
          }
        ]
      }
    },
    "/api/v1/catalog/{table}/{id}": {
      "get": {
        "summary": "Obtener registro",
        "responses": {
          "200": {
            "description": "OK"
          }
        },
        "parameters": [
          {
            "name": "table",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            },
            "description": "Nombre de tabla/vista permitida (ver /api/v1/catalog)"
          },
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "integer"
            },
            "description": "Parametro de ruta id"
          }
        ]
      },
      "patch": {
        "summary": "Actualizar",
        "requestBody": {
          "required": false,
          "content": {
            "application/json": {
              "schema": {
                "type": "object",
                "additionalProperties": true,
                "example": {}
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "OK"
          }
        },
        "parameters": [
          {
            "name": "table",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            },
            "description": "Nombre de tabla/vista permitida (ver /api/v1/catalog)"
          },
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "integer"
            },
            "description": "Parametro de ruta id"
          }
        ]
      },
      "delete": {
        "summary": "Eliminar",
        "responses": {
          "200": {
            "description": "Eliminado"
          }
        },
        "parameters": [
          {
            "name": "table",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            },
            "description": "Nombre de tabla/vista permitida (ver /api/v1/catalog)"
          },
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "integer"
            },
            "description": "Parametro de ruta id"
          }
        ]
      }
    },
    "/api/v1/users/{uid}/addresses": {
      "get": {
        "summary": "Listar direcciones (Mongo)",
        "parameters": [
          {
            "name": "uid",
            "in": "path",
            "required": true,
            "schema": {
              "type": "integer"
            },
            "description": "Parametro de ruta uid"
          },
          {
            "name": "page",
            "in": "query",
            "required": false,
            "schema": {
              "type": "integer",
              "minimum": 1,
              "default": 1
            }
          },
          {
            "name": "limit",
            "in": "query",
            "required": false,
            "schema": {
              "type": "integer",
              "minimum": 1,
              "maximum": 100,
              "default": 20
            }
          }
        ],
        "responses": {
          "200": {
            "description": "OK"
          }
        }
      },
      "post": {
        "summary": "Crear direccion (valida FK usuario en SQL)",
        "requestBody": {
          "required": false,
          "content": {
            "application/json": {
              "schema": {
                "type": "object",
                "additionalProperties": true,
                "example": {
                  "calle": "Av 1",
                  "ciudad": "Xicotepec",
                  "estado": "Puebla",
                  "cp": "73080",
                  "pais": "MX"
                }
              }
            }
          }
        },
        "responses": {
          "201": {
            "description": "Creado"
          }
        },
        "parameters": [
          {
            "name": "uid",
            "in": "path",
            "required": true,
            "schema": {
              "type": "integer"
            },
            "description": "Parametro de ruta uid"
          }
        ]
      }
    },
    "/api/v1/users/{uid}/addresses/{id}": {
      "get": {
        "summary": "Detalle",
        "responses": {
          "200": {
            "description": "OK"
          }
        },
        "parameters": [
          {
            "name": "uid",
            "in": "path",
            "required": true,
            "schema": {
              "type": "integer"
            },
            "description": "Parametro de ruta uid"
          },
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "integer"
            },
            "description": "Parametro de ruta id"
          }
        ]
      },
      "patch": {
        "summary": "Actualizar",
        "requestBody": {
          "required": false,
          "content": {
            "application/json": {
              "schema": {
                "type": "object",
                "additionalProperties": true,
                "example": {}
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "OK"
          }
        },
        "parameters": [
          {
            "name": "uid",
            "in": "path",
            "required": true,
            "schema": {
              "type": "integer"
            },
            "description": "Parametro de ruta uid"
          },
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "integer"
            },
            "description": "Parametro de ruta id"
          }
        ]
      },
      "delete": {
        "summary": "Eliminar",
        "responses": {
          "200": {
            "description": "Eliminado"
          }
        },
        "parameters": [
          {
            "name": "uid",
            "in": "path",
            "required": true,
            "schema": {
              "type": "integer"
            },
            "description": "Parametro de ruta uid"
          },
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "integer"
            },
            "description": "Parametro de ruta id"
          }
        ]
      }
    },
    "/api/v1/products/{pid}/reviews": {
      "get": {
        "summary": "Listar resenas de un producto (MongoDB)",
        "security": [],
        "parameters": [
          {
            "name": "pid",
            "in": "path",
            "required": true,
            "schema": {
              "type": "integer"
            },
            "description": "Parametro de ruta pid"
          },
          {
            "name": "page",
            "in": "query",
            "required": false,
            "schema": {
              "type": "integer",
              "minimum": 1,
              "default": 1
            }
          },
          {
            "name": "limit",
            "in": "query",
            "required": false,
            "schema": {
              "type": "integer",
              "minimum": 1,
              "maximum": 100,
              "default": 20
            }
          }
        ],
        "responses": {
          "200": {
            "description": "OK"
          }
        },
        "tags": [
          "07 Reviews (MongoDB)"
        ]
      },
      "post": {
        "summary": "Registrar resena por ruta de producto (MongoDB)",
        "requestBody": {
          "required": false,
          "content": {
            "application/json": {
              "schema": {
                "type": "object",
                "additionalProperties": true,
                "example": {
                  "id_usuario": 1,
                  "rating": 5,
                  "comentario": "ok"
                }
              }
            }
          }
        },
        "responses": {
          "201": {
            "description": "Creado"
          }
        },
        "parameters": [
          {
            "name": "pid",
            "in": "path",
            "required": true,
            "schema": {
              "type": "integer"
            },
            "description": "Parametro de ruta pid"
          }
        ],
        "tags": [
          "07 Reviews (MongoDB)"
        ]
      }
    },
    "/api/v1/products/{pid}/reviews/{id}": {
      "get": {
        "summary": "Detalle",
        "security": [],
        "responses": {
          "200": {
            "description": "OK"
          }
        },
        "parameters": [
          {
            "name": "pid",
            "in": "path",
            "required": true,
            "schema": {
              "type": "integer"
            },
            "description": "Parametro de ruta pid"
          },
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "integer"
            },
            "description": "Parametro de ruta id"
          }
        ]
      },
      "patch": {
        "summary": "Actualizar",
        "requestBody": {
          "required": false,
          "content": {
            "application/json": {
              "schema": {
                "type": "object",
                "additionalProperties": true,
                "example": {}
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "OK"
          }
        },
        "parameters": [
          {
            "name": "pid",
            "in": "path",
            "required": true,
            "schema": {
              "type": "integer"
            },
            "description": "Parametro de ruta pid"
          },
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "integer"
            },
            "description": "Parametro de ruta id"
          }
        ]
      },
      "delete": {
        "summary": "Eliminar",
        "responses": {
          "200": {
            "description": "Eliminado"
          }
        },
        "parameters": [
          {
            "name": "pid",
            "in": "path",
            "required": true,
            "schema": {
              "type": "integer"
            },
            "description": "Parametro de ruta pid"
          },
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "integer"
            },
            "description": "Parametro de ruta id"
          }
        ]
      }
    },
    "/api/v1/orders/{oid}/tracking": {
      "get": {
        "summary": "Tracking por pedido",
        "parameters": [
          {
            "name": "oid",
            "in": "path",
            "required": true,
            "schema": {
              "type": "integer"
            },
            "description": "Parametro de ruta oid"
          },
          {
            "name": "page",
            "in": "query",
            "required": false,
            "schema": {
              "type": "integer",
              "minimum": 1,
              "default": 1
            }
          },
          {
            "name": "limit",
            "in": "query",
            "required": false,
            "schema": {
              "type": "integer",
              "minimum": 1,
              "maximum": 100,
              "default": 20
            }
          }
        ],
        "responses": {
          "200": {
            "description": "OK"
          }
        }
      },
      "post": {
        "summary": "Crear tracking",
        "requestBody": {
          "required": false,
          "content": {
            "application/json": {
              "schema": {
                "type": "object",
                "additionalProperties": true,
                "example": {
                  "estado_actual": "en_preparacion"
                }
              }
            }
          }
        },
        "responses": {
          "201": {
            "description": "Creado"
          }
        },
        "parameters": [
          {
            "name": "oid",
            "in": "path",
            "required": true,
            "schema": {
              "type": "integer"
            },
            "description": "Parametro de ruta oid"
          }
        ]
      }
    },
    "/api/v1/orders/{oid}/tracking/{id}": {
      "patch": {
        "summary": "Actualizar / agregar evento historial",
        "requestBody": {
          "required": false,
          "content": {
            "application/json": {
              "schema": {
                "type": "object",
                "additionalProperties": true,
                "example": {
                  "estado_actual": "en_transito"
                }
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "OK"
          }
        },
        "parameters": [
          {
            "name": "oid",
            "in": "path",
            "required": true,
            "schema": {
              "type": "integer"
            },
            "description": "Parametro de ruta oid"
          },
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "integer"
            },
            "description": "Parametro de ruta id"
          }
        ]
      },
      "delete": {
        "summary": "Eliminar (admin/superadmin)",
        "responses": {
          "200": {
            "description": "Eliminado"
          }
        },
        "parameters": [
          {
            "name": "oid",
            "in": "path",
            "required": true,
            "schema": {
              "type": "integer"
            },
            "description": "Parametro de ruta oid"
          },
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "integer"
            },
            "description": "Parametro de ruta id"
          }
        ]
      }
    },
    "/api/v1/users/{id}/profile": {
      "get": {
        "summary": "Perfil hibrido (SQL+Mongo)",
        "responses": {
          "200": {
            "description": "OK"
          },
          "404": {
            "description": "No encontrado"
          }
        },
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "integer"
            },
            "description": "Parametro de ruta id"
          }
        ]
      }
    },
    "/api/v1/products/{id}/detail": {
      "get": {
        "summary": "Detalle hibrido producto + reviews/avg",
        "security": [],
        "responses": {
          "200": {
            "description": "OK"
          },
          "404": {
            "description": "No encontrado"
          }
        },
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "integer"
            },
            "description": "Parametro de ruta id"
          }
        ]
      }
    },
    "/api/v1/orders/{id}/detail": {
      "get": {
        "summary": "Detalle hibrido pedido+items+tracking",
        "responses": {
          "200": {
            "description": "OK"
          },
          "404": {
            "description": "No encontrado"
          }
        },
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "integer"
            },
            "description": "Parametro de ruta id"
          }
        ]
      }
    },
    "/api/v1/addresses": {
      "get": {
        "summary": "Listar domicilios (SQL)",
        "parameters": [
          {
            "name": "page",
            "in": "query",
            "required": false,
            "schema": {
              "type": "integer",
              "minimum": 1,
              "default": 1
            }
          },
          {
            "name": "limit",
            "in": "query",
            "required": false,
            "schema": {
              "type": "integer",
              "minimum": 1,
              "maximum": 100,
              "default": 20
            }
          }
        ],
        "responses": {
          "200": {
            "description": "OK"
          }
        }
      },
      "post": {
        "summary": "Crear domicilio (tb_user_addresses + tbd_address_components + Mongo)",
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "type": "object",
                "required": [
                  "address_label"
                ],
                "properties": {
                  "user_ID": {
                    "type": "integer"
                  },
                  "address_label": {
                    "type": "string",
                    "example": "Casa"
                  },
                  "recipient_name": {
                    "type": "string"
                  },
                  "recipient_phone": {
                    "type": "string"
                  },
                  "delivery_instructions": {
                    "type": "string"
                  },
                  "is_default": {
                    "type": "boolean",
                    "default": true
                  },
                  "calle": {
                    "type": "string"
                  },
                  "numero_exterior": {
                    "type": "string"
                  },
                  "numero_interior": {
                    "type": "string"
                  },
                  "colonia": {
                    "type": "string"
                  },
                  "ciudad": {
                    "type": "string"
                  },
                  "estado": {
                    "type": "string"
                  },
                  "cp": {
                    "type": "string"
                  },
                  "pais": {
                    "type": "string",
                    "example": "MX"
                  },
                  "referencias": {
                    "type": "string"
                  }
                }
              },
              "example": {
                "user_ID": 7587,
                "address_label": "Casa",
                "recipient_name": "Caso Uno",
                "recipient_phone": "7640000001",
                "calle": "Calle 1",
                "ciudad": "Xicotepec",
                "estado": "Puebla",
                "cp": "73080",
                "pais": "MX",
                "is_default": true
              }
            }
          }
        },
        "responses": {
          "201": {
            "description": "Creado"
          },
          "401": {
            "description": "Token faltante o invalido"
          },
          "403": {
            "description": "Sin permisos para la accion"
          },
          "422": {
            "description": "Datos invalidos (validacion Zod)"
          }
        },
        "description": "Crea domicilio (tb_user_addresses + tbd_address_components). Acepta campos tipo Mongo: calle, ciudad, estado, cp, pais."
      }
    },
    "/api/v1/addresses/{id}": {
      "get": {
        "summary": "Detalle domicilio",
        "responses": {
          "200": {
            "description": "OK"
          }
        },
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "integer"
            },
            "description": "Parametro de ruta id"
          }
        ]
      },
      "patch": {
        "summary": "Actualizar domicilio",
        "requestBody": {
          "required": false,
          "content": {
            "application/json": {
              "schema": {
                "type": "object",
                "additionalProperties": true,
                "example": {}
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "OK"
          }
        },
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "integer"
            },
            "description": "Parametro de ruta id"
          }
        ]
      },
      "delete": {
        "summary": "Eliminar domicilio",
        "responses": {
          "204": {
            "description": "Eliminado"
          }
        },
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "integer"
            },
            "description": "Parametro de ruta id"
          }
        ]
      }
    },
    "/api/v1/people": {
      "get": {
        "summary": "Listar personas (tb_people)",
        "parameters": [
          {
            "name": "page",
            "in": "query",
            "required": false,
            "schema": {
              "type": "integer",
              "minimum": 1,
              "default": 1
            }
          },
          {
            "name": "limit",
            "in": "query",
            "required": false,
            "schema": {
              "type": "integer",
              "minimum": 1,
              "maximum": 100,
              "default": 20
            }
          }
        ],
        "responses": {
          "200": {
            "description": "OK"
          }
        }
      },
      "post": {
        "summary": "Crear persona",
        "requestBody": {
          "required": false,
          "content": {
            "application/json": {
              "schema": {
                "type": "object",
                "additionalProperties": true,
                "example": {
                  "given_names": "Nombre",
                  "family_names": "Apellido"
                }
              }
            }
          }
        },
        "responses": {
          "201": {
            "description": "Creado"
          }
        }
      }
    },
    "/api/v1/people/{id}": {
      "get": {
        "summary": "Detalle persona",
        "responses": {
          "200": {
            "description": "OK"
          }
        },
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "integer"
            },
            "description": "Parametro de ruta id"
          }
        ]
      },
      "patch": {
        "summary": "Actualizar persona",
        "requestBody": {
          "required": false,
          "content": {
            "application/json": {
              "schema": {
                "type": "object",
                "additionalProperties": true,
                "example": {}
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "OK"
          }
        },
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "integer"
            },
            "description": "Parametro de ruta id"
          }
        ]
      },
      "delete": {
        "summary": "Eliminar persona",
        "responses": {
          "204": {
            "description": "Eliminado"
          }
        },
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "integer"
            },
            "description": "Parametro de ruta id"
          }
        ]
      }
    },
    "/api/v1/orders/{id}/cancel-items": {
      "post": {
        "summary": "Cancelaci?n parcial de items + rec?lculo + reembolso",
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "type": "object",
                "required": [
                  "items"
                ],
                "properties": {
                  "reason": {
                    "type": "string"
                  },
                  "items": {
                    "type": "array",
                    "minItems": 1,
                    "items": {
                      "type": "object",
                      "required": [
                        "product_ID",
                        "quantity"
                      ],
                      "properties": {
                        "product_ID": {
                          "type": "integer"
                        },
                        "quantity": {
                          "type": "integer",
                          "minimum": 1
                        }
                      }
                    }
                  }
                }
              },
              "example": {
                "reason": "Producto danado",
                "items": [
                  {
                    "product_ID": 704,
                    "quantity": 1
                  }
                ]
              }
            }
          }
        },
        "responses": {
          "201": {
            "description": "Cancelaci?n/reembolso creado"
          },
          "401": {
            "description": "Token faltante o invalido"
          },
          "403": {
            "description": "Sin permisos para la accion"
          },
          "422": {
            "description": "Datos invalidos (validacion Zod)"
          }
        },
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "integer"
            },
            "description": "Parametro de ruta id"
          }
        ],
        "description": "Cancelacion parcial de items: repone stock, recalcula totales y registra reembolso parcial en tb_order_cancellations."
      }
    },
    "/api/v1/returns": {
      "get": {
        "summary": "Listar devoluciones",
        "parameters": [
          {
            "name": "page",
            "in": "query",
            "required": false,
            "schema": {
              "type": "integer",
              "minimum": 1,
              "default": 1
            }
          },
          {
            "name": "limit",
            "in": "query",
            "required": false,
            "schema": {
              "type": "integer",
              "minimum": 1,
              "maximum": 100,
              "default": 20
            }
          }
        ],
        "responses": {
          "200": {
            "description": "OK"
          }
        }
      },
      "post": {
        "summary": "Registrar devoluci?n (tb_returns + tbd_return_items) y reenv?o",
        "requestBody": {
          "required": false,
          "content": {
            "application/json": {
              "schema": {
                "type": "object",
                "additionalProperties": true,
                "example": {
                  "order_ID": 1,
                  "reason": "Producto da?ado",
                  "items": [
                    {
                      "product_ID": 1,
                      "quantity": 1
                    }
                  ],
                  "create_reshipment": true
                }
              }
            }
          }
        },
        "responses": {
          "201": {
            "description": "Creado"
          }
        }
      }
    },
    "/api/v1/returns/{id}": {
      "get": {
        "summary": "Detalle devoluci?n",
        "responses": {
          "200": {
            "description": "OK"
          }
        },
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "integer"
            },
            "description": "Parametro de ruta id"
          }
        ]
      }
    },
    "/api/v1/logs/sql": {
      "get": {
        "summary": "Actividad 12 - Bitacora SQL (tb_logs)",
        "parameters": [
          {
            "name": "page",
            "in": "query",
            "required": false,
            "schema": {
              "type": "integer",
              "minimum": 1,
              "default": 1
            }
          },
          {
            "name": "limit",
            "in": "query",
            "required": false,
            "schema": {
              "type": "integer",
              "minimum": 1,
              "maximum": 100,
              "default": 20
            }
          }
        ],
        "responses": {
          "200": {
            "description": "OK"
          }
        },
        "tags": [
          "08 Audit Logs"
        ],
        "description": "Consulta bitacoras PostgreSQL: usuario, rol, operacion, fecha, IP, tabla, resultado. Solo admin/support/superadmin."
      }
    },
    "/api/v1/logs/nosql": {
      "get": {
        "summary": "Actividad 12 - Bitacora NoSQL (col_logs)",
        "parameters": [
          {
            "name": "page",
            "in": "query",
            "required": false,
            "schema": {
              "type": "integer",
              "minimum": 1,
              "default": 1
            }
          },
          {
            "name": "limit",
            "in": "query",
            "required": false,
            "schema": {
              "type": "integer",
              "minimum": 1,
              "maximum": 100,
              "default": 20
            }
          }
        ],
        "responses": {
          "200": {
            "description": "OK"
          }
        },
        "tags": [
          "08 Audit Logs"
        ],
        "description": "Consulta bitacoras MongoDB: usuario, rol, operacion, fecha, IP, coleccion, resultado. Solo admin/support/superadmin."
      }
    },
    "/api/v1/logs": {
      "get": {
        "summary": "Bitacora hibrida (SQL + Mongo)",
        "parameters": [
          {
            "name": "page",
            "in": "query",
            "required": false,
            "schema": {
              "type": "integer",
              "minimum": 1,
              "default": 1
            }
          },
          {
            "name": "limit",
            "in": "query",
            "required": false,
            "schema": {
              "type": "integer",
              "minimum": 1,
              "maximum": 100,
              "default": 20
            }
          }
        ],
        "responses": {
          "200": {
            "description": "OK"
          }
        },
        "tags": [
          "08 Audit Logs"
        ]
      }
    },
    "/api/v1/logs/requests/{requestId}": {
      "get": {
        "summary": "Correlacion por requestId",
        "responses": {
          "200": {
            "description": "OK"
          }
        },
        "parameters": [
          {
            "name": "requestId",
            "in": "path",
            "required": true,
            "schema": {
              "type": "string"
            },
            "description": "UUID de correlacion (request_id)"
          }
        ]
      }
    },
    "/api/v1/logs/statistics": {
      "get": {
        "summary": "Estadisticas de bitacoras",
        "responses": {
          "200": {
            "description": "OK"
          }
        },
        "tags": [
          "08 Audit Logs"
        ]
      }
    },
    "/api/v1/users/payment-methods": {
      "post": {
        "summary": "Actividad 06 (alias) - Registrar metodo de pago simulado",
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "type": "object",
                "properties": {
                  "user_ID": {
                    "type": "integer",
                    "description": "Opcional (por defecto usuario autenticado)"
                  },
                  "type_code": {
                    "type": "string",
                    "enum": [
                      "DEBIT_CARD",
                      "CREDIT_CARD",
                      "DIGITAL_SPIN",
                      "SPEI",
                      "CASH",
                      "GIFT_COUPON"
                    ],
                    "example": "DEBIT_CARD"
                  },
                  "label": {
                    "type": "string",
                    "example": "Tarjeta Debito Personal"
                  },
                  "card_number": {
                    "type": "string",
                    "example": "4111111111111111"
                  },
                  "provider": {
                    "type": "string",
                    "example": "VISA"
                  },
                  "is_default": {
                    "type": "boolean",
                    "example": true
                  }
                }
              },
              "example": {
                "type_code": "DEBIT_CARD",
                "label": "Tarjeta Debito Personal",
                "card_number": "4111111111111111",
                "provider": "VISA",
                "is_default": true
              }
            }
          }
        },
        "responses": {
          "201": {
            "description": "Metodo de pago creado y vinculado al usuario"
          }
        },
        "description": "Registra metodo de pago (ej. tarjeta 16 digitos) asociado al usuario y persiste la relacion en tbd_user_payment_methods.",
        "tags": [
          "04 Payment Methods & Transactions"
        ]
      },
      "get": {
        "tags": [
          "04 Payment Methods & Transactions"
        ],
        "summary": "Listar metodos de pago (alias)",
        "responses": {
          "200": {
            "description": "OK"
          }
        }
      }
    },
    "/api/v1/payments/{id}/authorize": {
      "patch": {
        "tags": [
          "04 Payment Methods & Transactions"
        ],
        "summary": "Actividad 08 - Autorizar pago pendiente",
        "description": "Actualiza transaccion en tb_payment_transaction a AUTORIZADA. Solo roles admin/support/superadmin. Promueve al usuario de common_user a buyer tras autorizacion.",
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "integer"
            },
            "example": 1
          }
        ],
        "requestBody": {
          "required": false,
          "content": {
            "application/json": {
              "schema": {
                "type": "object",
                "properties": {
                  "notes": {
                    "type": "string",
                    "example": "Autorizado por administracion"
                  }
                }
              },
              "example": {
                "notes": "Autorizado por administracion"
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "Pago autorizado; usuario promovido a buyer"
          },
          "401": {
            "description": "No autenticado"
          },
          "403": {
            "description": "Sin permisos (requiere admin/support/superadmin)"
          },
          "404": {
            "description": "Pago no encontrado"
          }
        }
      }
    },
    "/api/v1/shipments/{id}/deliver": {
      "patch": {
        "tags": [
          "06 Shipments (Hybrid)"
        ],
        "summary": "Actividad 11 - Simular entrega del envio",
        "description": "Marca el envio como entregado: actualiza tb_shipments/tb_buyer_orders en PostgreSQL y agrega evento de entrega en MongoDB (col_shipment_tracking).",
        "parameters": [
          {
            "name": "id",
            "in": "path",
            "required": true,
            "schema": {
              "type": "integer"
            },
            "example": 1
          }
        ],
        "requestBody": {
          "required": false,
          "content": {
            "application/json": {
              "schema": {
                "type": "object",
                "properties": {
                  "delivery_notes": {
                    "type": "string",
                    "example": "Entregado en domicilio"
                  },
                  "delivery_type": {
                    "type": "string",
                    "example": "home"
                  }
                }
              },
              "example": {
                "delivery_notes": "Entregado en domicilio",
                "delivery_type": "home"
              }
            }
          }
        },
        "responses": {
          "200": {
            "description": "Envio entregado (SQL + Mongo actualizado)"
          },
          "404": {
            "description": "Envio no encontrado"
          }
        }
      }
    },
    "/api/v1/reviews": {
      "post": {
        "tags": [
          "07 Reviews (MongoDB)"
        ],
        "summary": "Actividad 11 - Registrar resena de producto comprado (MongoDB)",
        "description": "Permite a buyer registrar resena en col_products_reviews. Valida que el usuario compro y recibio (Delivered) el producto. Guarda en MongoDB.",
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "type": "object",
                "required": [
                  "product_id",
                  "rating",
                  "comentario"
                ],
                "properties": {
                  "product_id": {
                    "type": "integer",
                    "example": 1
                  },
                  "rating": {
                    "type": "integer",
                    "minimum": 1,
                    "maximum": 5,
                    "example": 5
                  },
                  "titulo": {
                    "type": "string",
                    "example": "Excelente producto"
                  },
                  "comentario": {
                    "type": "string",
                    "example": "Llego en buen estado y funciona perfecto."
                  }
                }
              },
              "example": {
                "product_id": 1,
                "rating": 5,
                "titulo": "Excelente producto",
                "comentario": "Llego en buen estado y funciona perfecto."
              }
            }
          }
        },
        "responses": {
          "201": {
            "description": "Resena registrada en MongoDB"
          },
          "403": {
            "description": "No compro el producto / no es buyer"
          },
          "409": {
            "description": "Producto aun no entregado"
          }
        }
      },
      "get": {
        "tags": [
          "07 Reviews (MongoDB)"
        ],
        "summary": "Listar resenas (MongoDB)",
        "security": []
      }
    },
    "/api/v1/reviews/{id}": {
      "get": {
        "tags": [
          "07 Reviews (MongoDB)"
        ],
        "summary": "Detalle de resena (MongoDB)",
        "security": []
      }
    }
  },
  "tags": [
    {
      "name": "01 Auth & Users",
      "description": "Registro, login y perfil. Flujo inicia con user_not_registered -> common_user."
    },
    {
      "name": "02 Products",
      "description": "Catalogo de productos (tb_products)."
    },
    {
      "name": "03 Carts",
      "description": "Carrito y items (tb_carts, tbd_carts_items)."
    },
    {
      "name": "04 Payment Methods & Transactions",
      "description": "Metodos de pago y transacciones (tbd_user_payment_methods, tb_payments, tb_payment_transaction)."
    },
    {
      "name": "05 Orders",
      "description": "Ordenes de compra (tb_buyer_orders, tbd_order_items)."
    },
    {
      "name": "06 Shipments (Hybrid)",
      "description": "Envios hibridos PostgreSQL (tb_shipments) + MongoDB (col_shipment_tracking)."
    },
    {
      "name": "07 Reviews (MongoDB)",
      "description": "Resenas de productos en MongoDB (col_products_reviews)."
    },
    {
      "name": "08 Audit Logs",
      "description": "Bitacoras PostgreSQL (tb_logs) y MongoDB (col_logs)."
    },
    {
      "name": "09 Admin / Catalog",
      "description": "Endpoints administrativos y CRUD de apoyo."
    }
  ]
};
