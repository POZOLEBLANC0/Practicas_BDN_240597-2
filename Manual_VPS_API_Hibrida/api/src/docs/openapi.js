module.exports = {
  "openapi": "3.0.3",
  "info": {
    "title": "UTXJ E-Commerce Hybrid API",
    "version": "1.0.0",
    "description": "API REST hibrida SQL (PostgreSQL) + NoSQL (MongoDB) con auditoria correlacionada por request_id."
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
        }
      }
    },
    "/api/v1/auth/register": {
      "post": {
        "summary": "Registro de usuario (rol inicial: common)",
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
                    "description": "Correo unico del usuario",
                    "example": "caso1.demo@utxj.test"
                  },
                  "nick": {
                    "type": "string",
                    "minLength": 2,
                    "maxLength": 50,
                    "description": "Apodo unico",
                    "example": "caso1demo"
                  },
                  "password": {
                    "type": "string",
                    "minLength": 4,
                    "maxLength": 100,
                    "description": "Contrasena (min 4)",
                    "example": "Test1234!"
                  },
                  "given_names": {
                    "type": "string",
                    "maxLength": 150,
                    "default": "Nombre",
                    "description": "Nombres (tb_people.given_names)",
                    "example": "Caso"
                  },
                  "family_names": {
                    "type": "string",
                    "maxLength": 150,
                    "default": "Apellido",
                    "description": "Apellidos (tb_people.family_names)",
                    "example": "Uno"
                  },
                  "courtesy_title": {
                    "type": "string",
                    "maxLength": 20,
                    "nullable": true,
                    "description": "Titulo de cortesia (tb_people.courtesy_title): Sr., Sra., Dr., Lic.",
                    "example": "Sr."
                  },
                  "birth_date": {
                    "type": "string",
                    "nullable": true,
                    "description": "Fecha de nacimiento YYYY-MM-DD (tb_people.birth_date)",
                    "example": "2000-01-15"
                  },
                  "gender": {
                    "type": "string",
                    "enum": [
                      "Hombre",
                      "Mujer",
                      "Prefiero no decirlo"
                    ],
                    "description": "Genero (tb_people.gender)",
                    "example": "Hombre"
                  },
                  "country_code": {
                    "type": "string",
                    "minLength": 2,
                    "maxLength": 2,
                    "nullable": true,
                    "description": "Nacionalidad ISO 3166-1 alpha-2, 2 letras (tb_people.country_code): MX, US, CA",
                    "example": "MX"
                  },
                  "phone": {
                    "type": "string",
                    "maxLength": 25,
                    "nullable": true,
                    "description": "Telefono de contacto (tb_people.phone)",
                    "example": "7640000001"
                  }
                }
              },
              "example": {
                "email": "caso1.demo@utxj.test",
                "nick": "caso1demo",
                "password": "Test1234!",
                "given_names": "Caso",
                "family_names": "Uno",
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
            "description": "Creado"
          },
          "409": {
            "description": "Conflicto"
          }
        },
        "description": "El campo role se ignora: todo usuario nuevo se crea con rol common y sube a buyer con su primer pago autorizado."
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
        "summary": "Listar productos (filtros categoria/precio/vendedor/q)",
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
        }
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
        "summary": "Obtener producto",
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
        }
      },
      "post": {
        "summary": "Crear carrito",
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "type": "object",
                "properties": {
                  "user_ID": {
                    "type": "integer",
                    "description": "Solo admin/superadmin puede crearlo para otro usuario"
                  },
                  "status": {
                    "type": "boolean",
                    "default": true
                  }
                }
              },
              "example": {
                "user_ID": 7587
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
        "description": "Crea (o devuelve, es idempotente por usuario) el carrito abierto del usuario autenticado."
      }
    },
    "/api/v1/carts/{id}": {
      "get": {
        "summary": "Detalle carrito",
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
        "summary": "Agregar item",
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
                    "description": "ID del producto (tb_products)"
                  },
                  "provider_ID": {
                    "type": "integer",
                    "description": "Opcional; si se omite se resuelve desde tbd_products_users_providers"
                  },
                  "quantity": {
                    "type": "integer",
                    "minimum": 1
                  }
                }
              },
              "example": {
                "product_ID": 704,
                "quantity": 2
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
        "description": "Agrega un producto al carrito. Si ya existe el mismo producto, suma la cantidad (ON CONFLICT DO UPDATE)."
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
        "summary": "Listar pedidos",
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
        "summary": "Crear pedido + items (hibrido SQL+Mongo tracking)",
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "type": "object",
                "description": "Dos modos: (A) desde carrito con cart_id; (B) directo con items[]. Los IDs de item van en MAYUSCULA: product_ID / provider_ID.",
                "properties": {
                  "user_id": {
                    "type": "integer",
                    "description": "Comprador/owner de la orden (por defecto el usuario del token)"
                  },
                  "cart_id": {
                    "type": "integer",
                    "description": "Modo A: toma los items del carrito y descuenta stock"
                  },
                  "items": {
                    "type": "array",
                    "description": "Modo B: items directos sin carrito",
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
                        "provider_ID": {
                          "type": "integer"
                        },
                        "quantity": {
                          "type": "integer",
                          "minimum": 1
                        },
                        "unit_price": {
                          "type": "number"
                        }
                      }
                    }
                  },
                  "shipping_cost": {
                    "type": "number",
                    "minimum": 0,
                    "default": 0
                  },
                  "address_id": {
                    "type": "integer"
                  },
                  "coupon_code": {
                    "type": "string"
                  },
                  "fulfillment_status": {
                    "type": "string",
                    "default": "Pending"
                  }
                }
              },
              "examples": {
                "desde_carrito": {
                  "summary": "Modo A: desde carrito",
                  "value": {
                    "user_id": 7587,
                    "cart_id": 1,
                    "shipping_cost": 99
                  }
                },
                "items_directos": {
                  "summary": "Modo B: items directos",
                  "value": {
                    "user_id": 7587,
                    "items": [
                      {
                        "product_ID": 704,
                        "quantity": 2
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
            "description": "Creado"
          },
          "202": {
            "description": "Creado con tracking pendiente"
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
        "description": "Crea un pedido. Modo A (recomendado): mandar cart_id. Modo B: mandar items[] con product_ID en mayuscula. Valida stock real y descuenta inventario; si no alcanza responde 409 con stock_insufficient."
      }
    },
    "/api/v1/orders/{id}": {
      "get": {
        "summary": "Detalle pedido",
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
    "/api/v1/orders/{id}/status": {
      "patch": {
        "summary": "Cambiar estado de pedido",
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
        "description": "Actualiza el estado de atencion del pedido. Valores aceptados: Pending, Accepted/Atendida, Preparing, Sent, Delivered, Canceled, Returned."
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
        }
      },
      "post": {
        "summary": "Crear pago",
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
                    "type": "integer"
                  },
                  "user_payment_method_ID": {
                    "type": "integer",
                    "nullable": true
                  },
                  "amount": {
                    "type": "number",
                    "description": "Opcional; por defecto el total del pedido"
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
                    "default": "single"
                  },
                  "installments": {
                    "type": "integer",
                    "minimum": 1,
                    "maximum": 60,
                    "description": "Mensualidades (solo installment)"
                  },
                  "installment_number": {
                    "type": "integer",
                    "minimum": 1
                  },
                  "force_outcome": {
                    "type": "string",
                    "enum": [
                      "approved",
                      "rejected"
                    ],
                    "description": "Solo pruebas: fuerza el resultado bancario"
                  },
                  "rejection_reason": {
                    "type": "string"
                  }
                }
              },
              "example": {
                "order_ID": 1,
                "user_payment_method_ID": 1,
                "payment_type": "single"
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
        "description": "Registra el intento de pago. Genera SIEMPRE 2 filas en tb_payment_transaction (peticion + respuesta bancaria). Si la respuesta es AUTORIZADA, promueve al usuario de common a buyer."
      }
    },
    "/api/v1/payments/{id}": {
      "get": {
        "summary": "Detalle pago",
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
        }
      },
      "post": {
        "summary": "Crear",
        "requestBody": {
          "required": true,
          "content": {
            "application/json": {
              "schema": {
                "type": "object",
                "properties": {
                  "user_ID": {
                    "type": "integer",
                    "description": "Opcional; por defecto el usuario del token"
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
                    ]
                  },
                  "label": {
                    "type": "string"
                  },
                  "provider": {
                    "type": "string",
                    "example": "VISA"
                  },
                  "card_number": {
                    "type": "string",
                    "example": "4111111111111111",
                    "description": "Simulado; solo se guardan los ultimos 4"
                  },
                  "clabe": {
                    "type": "string"
                  },
                  "coupon_code": {
                    "type": "string"
                  },
                  "is_default": {
                    "type": "boolean"
                  }
                }
              },
              "example": {
                "user_ID": 7587,
                "type_code": "DEBIT_CARD",
                "label": "Tarjeta Debito",
                "card_number": "4111111111111111",
                "provider": "VISA"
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
        "description": "Crea tipo + metodo base + metodo dependiente del usuario. Para tarjeta usa type_code DEBIT_CARD o CREDIT_CARD."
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
        }
      },
      "post": {
        "summary": "Crear envio",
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
                    "type": "integer"
                  },
                  "address_ID": {
                    "type": "integer",
                    "nullable": true
                  },
                  "carrier": {
                    "type": "string",
                    "example": "DHL"
                  },
                  "tracking_number": {
                    "type": "string"
                  },
                  "delivery_type": {
                    "type": "string",
                    "enum": [
                      "home",
                      "pickup_point",
                      "reshipment"
                    ]
                  },
                  "delivered": {
                    "type": "boolean"
                  },
                  "delivery_notes": {
                    "type": "string"
                  }
                }
              },
              "example": {
                "order_ID": 1,
                "address_ID": 1,
                "carrier": "DHL",
                "delivery_type": "home",
                "delivered": true,
                "delivery_notes": "Entregado en casa"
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
        "description": "Crea el envio del pedido. Si delivered=true marca el pedido como Delivered y actualiza tracking (Mongo)."
      }
    },
    "/api/v1/shipments/{id}": {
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
        "summary": "Listar resenas",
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
        }
      },
      "post": {
        "summary": "Crear resena (valida FK SQL)",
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
        "summary": "Logs SQL",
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
      }
    },
    "/api/v1/logs/nosql": {
      "get": {
        "summary": "Logs NoSQL",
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
      }
    },
    "/api/v1/logs": {
      "get": {
        "summary": "Logs hibridos",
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
        "summary": "Estadisticas de logs",
        "responses": {
          "200": {
            "description": "OK"
          }
        }
      }
    }
  }
};
