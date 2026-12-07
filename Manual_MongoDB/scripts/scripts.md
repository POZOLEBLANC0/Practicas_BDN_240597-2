1\. mongodb/01\_users\_roles.js — Roles y usuarios del E-CommerceCubre los 7 roles del contexto e-commerce (superadmin, admin, seller, buyer, support, common, not\_registered) y crea al menos una cuenta por rol en admin (o en su BD de e-commerce según su estrategia).   JavaScript// Ejecutar conectado como usuario root/admin en mongosh:

// mongosh "mongodb://<ROOT\_USER>:<ROOT\_PASS>@<HOST>:<PORT>/admin" --file 01\_users\_roles.js



const dbAdmin = db.getSiblingDB("admin");

const shopDbName = "ecommerce\_nosql";



// 1. Roles personalizados (enfoque híbrido: roles integrados + personalizados)

const customRoles = \[

&#x20; {

&#x20;   role: "role\_superadmin\_ecom",

&#x20;   privileges: \[

&#x20;     { resource: { db: shopDbName, collection: "" }, actions: \["find", "insert", "update", "remove", "createIndex", "listIndexes"] },

&#x20;     { resource: { db: shopDbName, collection: "col\_logs" }, actions: \["find", "insert"] }

&#x20;   ],

&#x20;   roles: \[{ role: "dbAdmin", db: shopDbName }]

&#x20; },

&#x20; {

&#x20;   role: "role\_admin\_ecom",

&#x20;   privileges: \[

&#x20;     { resource: { db: shopDbName, collection: "col\_users\_adress" }, actions: \["find", "insert", "update"] },

&#x20;     { resource: { db: shopDbName, collection: "col\_products\_reviews" }, actions: \["find", "insert", "update", "remove"] },

&#x20;     { resource: { db: shopDbName, collection: "col\_shipment\_tracking" }, actions: \["find", "insert", "update"] },

&#x20;     { resource: { db: shopDbName, collection: "col\_logs" }, actions: \["find", "insert"] }

&#x20;   ],

&#x20;   roles: \[]

&#x20; },

&#x20; {

&#x20;   role: "role\_seller\_ecom",

&#x20;   privileges: \[

&#x20;     { resource: { db: shopDbName, collection: "col\_products\_reviews" }, actions: \["find", "update"] },

&#x20;     { resource: { db: shopDbName, collection: "col\_shipment\_tracking" }, actions: \["find", "update"] },

&#x20;     { resource: { db: shopDbName, collection: "col\_logs" }, actions: \["insert"] }

&#x20;   ],

&#x20;   roles: \[]

&#x20; },

&#x20; {

&#x20;   role: "role\_buyer\_ecom",

&#x20;   privileges: \[

&#x20;     { resource: { db: shopDbName, collection: "col\_users\_adress" }, actions: \["find", "insert", "update"] },

&#x20;     { resource: { db: shopDbName, collection: "col\_products\_reviews" }, actions: \["find", "insert", "update"] },

&#x20;     { resource: { db: shopDbName, collection: "col\_shipment\_tracking" }, actions: \["find"] },

&#x20;     { resource: { db: shopDbName, collection: "col\_logs" }, actions: \["insert"] }

&#x20;   ],

&#x20;   roles: \[]

&#x20; },

&#x20; {

&#x20;   role: "role\_support\_ecom",

&#x20;   privileges: \[

&#x20;     { resource: { db: shopDbName, collection: "col\_users\_adress" }, actions: \["find"] },

&#x20;     { resource: { db: shopDbName, collection: "col\_shipment\_tracking" }, actions: \["find", "update"] },

&#x20;     { resource: { db: shopDbName, collection: "col\_logs" }, actions: \["find", "insert"] }

&#x20;   ],

&#x20;   roles: \[]

&#x20; },

&#x20; {

&#x20;   role: "role\_common\_ecom",

&#x20;   privileges: \[

&#x20;     { resource: { db: shopDbName, collection: "col\_products\_reviews" }, actions: \["find"] },

&#x20;     { resource: { db: shopDbName, collection: "col\_logs" }, actions: \["insert"] }

&#x20;   ],

&#x20;   roles: \[]

&#x20; },

&#x20; {

&#x20;   role: "role\_not\_registered\_ecom",

&#x20;   privileges: \[

&#x20;     { resource: { db: shopDbName, collection: "col\_products\_reviews" }, actions: \["find"] }

&#x20;   ],

&#x20;   roles: \[]

&#x20; }

];



customRoles.forEach((r) => {

&#x20; try {

&#x20;   dbAdmin.createRole({

&#x20;     role: r.role,

&#x20;     privileges: r.privileges,

&#x20;     roles: r.roles

&#x20;   });

&#x20;   print("Rol creado: " + r.role);

&#x20; } catch (e) {

&#x20;   print("Aviso rol " + r.role + ": " + e.message);

&#x20; }

});



// 2. Al menos una cuenta por cada uno de los 7 roles

const users = \[

&#x20; { user: "usr\_superadmin", pwd: "CAMBIA\_CLAVE\_SUPERADMIN", roles: \[{ role: "role\_superadmin\_ecom", db: "admin" }, { role: "userAdminAnyDatabase", db: "admin" }] },

&#x20; { user: "usr\_admin", pwd: "CAMBIA\_CLAVE\_ADMIN", roles: \[{ role: "role\_admin\_ecom", db: "admin" }] },

&#x20; { user: "usr\_seller", pwd: "CAMBIA\_CLAVE\_SELLER", roles: \[{ role: "role\_seller\_ecom", db: "admin" }] },

&#x20; { user: "usr\_buyer", pwd: "CAMBIA\_CLAVE\_BUYER", roles: \[{ role: "role\_buyer\_ecom", db: "admin" }] },

&#x20; { user: "usr\_support", pwd: "CAMBIA\_CLAVE\_SUPPORT", roles: \[{ role: "role\_support\_ecom", db: "admin" }] },

&#x20; { user: "usr\_common", pwd: "CAMBIA\_CLAVE\_COMMON", roles: \[{ role: "role\_common\_ecom", db: "admin" }] },

&#x20; { user: "usr\_not\_registered", pwd: "CAMBIA\_CLAVE\_GUEST", roles: \[{ role: "role\_not\_registered\_ecom", db: "admin" }] }

];



users.forEach((u) => {

&#x20; try {

&#x20;   dbAdmin.createUser({

&#x20;     user: u.user,

&#x20;     pwd: u.pwd,

&#x20;     roles: u.roles

&#x20;   });

&#x20;   print("Usuario creado: " + u.user);

&#x20; } catch (e) {

&#x20;   print("Aviso usuario " + u.user + ": " + e.message);

&#x20; }

});

2\. mongodb/02\_collections\_schemas.js — Colecciones y JSON SchemasCrea las 4 colecciones (col\_users\_adress, col\_products\_reviews, col\_shipment\_tracking y col\_logs) con validación $jsonSchema en las 3 colecciones funcionales y campos completos en col\_logs.   JavaScriptconst dbEcom = db.getSiblingDB("ecommerce\_nosql");



dbEcom.createCollection("col\_users\_adress", {

&#x20; validator: {

&#x20;   $jsonSchema: {

&#x20;     bsonType: "object",

&#x20;     required: \["user\_id", "alias", "street", "city", "state", "postal\_code", "country", "is\_default"],

&#x20;     properties: {

&#x20;       user\_id: { bsonType: "int", description: "ID existente en PostgreSQL" },

&#x20;       alias: { bsonType: "string", minLength: 2 },

&#x20;       street: { bsonType: "string", minLength: 3 },

&#x20;       city: { bsonType: "string", minLength: 2 },

&#x20;       state: { bsonType: "string", minLength: 2 },

&#x20;       postal\_code: { bsonType: "string", minLength: 4 },

&#x20;       country: { bsonType: "string", minLength: 2 },

&#x20;       is\_default: { bsonType: "bool" }

&#x20;     }

&#x20;   }

&#x20; },

&#x20; validationLevel: "strict"

});



dbEcom.createCollection("col\_products\_reviews", {

&#x20; validator: {

&#x20;   $jsonSchema: {

&#x20;     bsonType: "object",

&#x20;     required: \["product\_id", "user\_id", "rating", "comment", "created\_at"],

&#x20;     properties: {

&#x20;       product\_id: { bsonType: "int", description: "ID de producto existente en PostgreSQL" },

&#x20;       user\_id: { bsonType: "int", description: "ID de usuario existente en PostgreSQL" },

&#x20;       rating: { bsonType: "int", minimum: 1, maximum: 5 },

&#x20;       comment: { bsonType: "string", minLength: 1 },

&#x20;       verified\_purchase: { bsonType: "bool" },

&#x20;       created\_at: { bsonType: "date" }

&#x20;     }

&#x20;   }

&#x20; },

&#x20; validationLevel: "strict"

});



dbEcom.createCollection("col\_shipment\_tracking", {

&#x20; validator: {

&#x20;   $jsonSchema: {

&#x20;     bsonType: "object",

&#x20;     required: \["order\_id", "user\_id", "tracking\_code", "carrier", "status", "updated\_at"],

&#x20;     properties: {

&#x20;       order\_id: { bsonType: "int", description: "ID de orden existente en PostgreSQL" },

&#x20;       user\_id: { bsonType: "int", description: "ID de usuario existente en PostgreSQL" },

&#x20;       tracking\_code: { bsonType: "string", minLength: 5 },

&#x20;       carrier: { bsonType: "string", minLength: 2 },

&#x20;       status: {

&#x20;         enum: \["pending", "packed", "in\_transit", "delivered", "cancelled"]

&#x20;       },

&#x20;       updated\_at: { bsonType: "date" }

&#x20;     }

&#x20;   }

&#x20; },

&#x20; validationLevel: "strict"

});



dbEcom.createCollection("col\_logs", {

&#x20; validator: {

&#x20;   $jsonSchema: {

&#x20;     bsonType: "object",

&#x20;     required: \["timestamp", "operation", "user", "role", "ip", "collection", "document\_id", "description", "status"],

&#x20;     properties: {

&#x20;       timestamp: { bsonType: "date" },

&#x20;       operation: { bsonType: "string" },

&#x20;       user: { bsonType: "string" },

&#x20;       role: { bsonType: "string" },

&#x20;       ip: { bsonType: "string" },

&#x20;       collection: { bsonType: "string" },

&#x20;       document\_id: {},

&#x20;       description: { bsonType: "string" },

&#x20;       status: { enum: \["success", "denied", "error"] },

&#x20;       before: {},

&#x20;       after: {}

&#x20;     }

&#x20;   }

&#x20; }

});



print("Colecciones y JSON Schemas configurados correctamente.");

3\. mongodb/03\_seed\_data.js — Datos de prueba (10+ por colección funcional)Asegúrate de reemplazar los valores de user\_id, product\_id y order\_id por IDs reales que existan en tu base de PostgreSQL antes de ejecutarlo.   JavaScriptconst dbEcom = db.getSiblingDB("ecommerce\_nosql");



const addresses = Array.from({ length: 10 }, (\_, i) => ({

&#x20; user\_id: 1 + (i % 5), // Ajusta a IDs reales de usuarios en PostgreSQL

&#x20; alias: i % 2 === 0 ? `Casa ${i + 1}` : `Oficina ${i + 1}`,

&#x20; street: `Calle Principal #${100 + i \\\* 10}`,

&#x20; city: "Xicotepec",

&#x20; state: "Puebla",

&#x20; postal\_code: `730${80 + (i % 10)}`,

&#x20; country: "MX",

&#x20; is\_default: i === 0

}));



const reviews = Array.from({ length: 10 }, (\_, i) => ({

&#x20; product\_id: 1 + (i % 5), // Ajusta a IDs reales de productos en PostgreSQL

&#x20; user\_id: 1 + (i % 5),

&#x20; rating: 1 + (i % 5),

&#x20; comment: `Reseña de prueba #${i + 1} sobre el producto`,

&#x20; verified\_purchase: i % 2 === 0,

&#x20; created\_at: new Date(Date.now() - i \* 86400000)

}));



const shipments = Array.from({ length: 10 }, (\_, i) => {

&#x20; const statuses = \["pending", "packed", "in\_transit", "delivered", "cancelled"];

&#x20; return {

&#x20;   order\_id: 1 + (i % 5), // Ajusta a IDs reales de órdenes en PostgreSQL

&#x20;   user\_id: 1 + (i % 5),

&#x20;   tracking\_code: `TRK-2026-00${10 + i}`,

&#x20;   carrier: i % 2 === 0 ? "DHL" : "Estafeta",

&#x20;   status: statuses\[i % statuses.length],

&#x20;   updated\_at: new Date()

&#x20; };

});



dbEcom.col\_users\_adress.insertMany(addresses);

dbEcom.col\_products\_reviews.insertMany(reviews);

dbEcom.col\_shipment\_tracking.insertMany(shipments);



print("Datos iniciales insertados (10 documentos por coleccion funcional).");

4\. mongodb/04\_indexes.js — Índices justificadosJavaScriptconst dbEcom = db.getSiblingDB("ecommerce\_nosql");



dbEcom.col\_users\_adress.createIndex({ user\_id: 1, is\_default: -1 }, { name: "idx\_addr\_user\_default" });

dbEcom.col\_products\_reviews.createIndex({ product\_id: 1, created\_at: -1 }, { name: "idx\_rev\_product\_date" });

dbEcom.col\_shipment\_tracking.createIndex({ tracking\_code: 1 }, { unique: true, name: "idx\_ship\_tracking\_code\_uq" });

dbEcom.col\_shipment\_tracking.createIndex({ user\_id: 1, status: 1 }, { name: "idx\_ship\_user\_status" });

dbEcom.col\_logs.createIndex({ timestamp: -1, user: 1 }, { name: "idx\_logs\_time\_user" });



print("Indices creados.");

5\. mongodb/05\_views.js — Al menos 5 vistas de MongoDBJavaScriptconst dbEcom = db.getSiblingDB("ecommerce\_nosql");



// 1. Direcciones predeterminadas por usuario

dbEcom.createView("vw\_default\_user\_addresses", "col\_users\_adress", \[

&#x20; { $match: { is\_default: true } },

&#x20; { $project: { \_id: 0, user\_id: 1, alias: 1, city: 1, state: 1, postal\_code: 1 } }

]);



// 2. Promedio de calificación y total de reseñas por producto

dbEcom.createView("vw\_product\_rating\_summary", "col\_products\_reviews", \[

&#x20; {

&#x20;   $group: {

&#x20;     \_id: "$product\_id",

&#x20;     avg\_rating: { $avg: "$rating" },

&#x20;     total\_reviews: { $sum: 1 }

&#x20;   }

&#x20; },

&#x20; { $sort: { avg\_rating: -1 } }

]);



// 3. Reseñas recientes con calificación alta (4 o 5 estrellas)

dbEcom.createView("vw\_top\_rated\_reviews", "col\_products\_reviews", \[

&#x20; { $match: { rating: { $gte: 4 } } },

&#x20; { $sort: { created\_at: -1 } }

]);



// 4. Envíos activos (no entregados ni cancelados)

dbEcom.createView("vw\_active\_shipments", "col\_shipment\_tracking", \[

&#x20; { $match: { status: { $in: \["pending", "packed", "in\_transit"] } } },

&#x20; { $sort: { updated\_at: -1 } }

]);



// 5. Resumen de auditoría por operación y estado

dbEcom.createView("vw\_logs\_summary", "col\_logs", \[

&#x20; {

&#x20;   $group: {

&#x20;     \_id: { operation: "$operation", status: "$status" },

&#x20;     total: { $sum: 1 }

&#x20;   }

&#x20; }

]);



print("5 vistas creadas correctamente.");

6\. mongodb/06\_tests\_crud.js — Pruebas CRUD y trazabilidad en col\_logsJavaScriptconst dbEcom = db.getSiblingDB("ecommerce\_nosql");



function logAudit({ operation, user, role, ip, collection, document\_id, description, status, before = null, after = null }) {

&#x20; dbEcom.col\_logs.insertOne({

&#x20;   timestamp: new Date(),

&#x20;   operation,

&#x20;   user,

&#x20;   role,

&#x20;   ip,

&#x20;   collection,

&#x20;   document\_id,

&#x20;   description,

&#x20;   status,

&#x20;   before,

&#x20;   after

&#x20; });

}



// CREATE

const insertRes = dbEcom.col\_products\_reviews.insertOne({

&#x20; product\_id: 1,

&#x20; user\_id: 1,

&#x20; rating: 5,

&#x20; comment: "Prueba CRUD insert",

&#x20; verified\_purchase: true,

&#x20; created\_at: new Date()

});

logAudit({

&#x20; operation: "CREATE",

&#x20; user: "usr\_admin",

&#x20; role: "admin",

&#x20; ip: "127.0.0.1",

&#x20; collection: "col\_products\_reviews",

&#x20; document\_id: insertRes.insertedId,

&#x20; description: "Insercion de resena de prueba",

&#x20; status: "success",

&#x20; after: { rating: 5, comment: "Prueba CRUD insert" }

});



// READ

const docLeido = dbEcom.col\_products\_reviews.findOne({ \_id: insertRes.insertedId }, { comment: 1, rating: 1 });

printjson(docLeido);



// UPDATE (guardando estado anterior y nuevo)

const antes = dbEcom.col\_products\_reviews.findOne({ \_id: insertRes.insertedId });

dbEcom.col\_products\_reviews.updateOne(

&#x20; { \_id: insertRes.insertedId },

&#x20; { $set: { rating: 4, comment: "Prueba CRUD actualizada" } }

);

const despues = dbEcom.col\_products\_reviews.findOne({ \_id: insertRes.insertedId });

logAudit({

&#x20; operation: "UPDATE",

&#x20; user: "usr\_admin",

&#x20; role: "admin",

&#x20; ip: "127.0.0.1",

&#x20; collection: "col\_products\_reviews",

&#x20; document\_id: insertRes.insertedId,

&#x20; description: "Actualizacion de calificacion y comentario",

&#x20; status: "success",

&#x20; before: antes,

&#x20; after: despues

});



// DELETE

dbEcom.col\_products\_reviews.deleteOne({ \_id: insertRes.insertedId });

logAudit({

&#x20; operation: "DELETE",

&#x20; user: "usr\_admin",

&#x20; role: "admin",

&#x20; ip: "127.0.0.1",

&#x20; collection: "col\_products\_reviews",

&#x20; document\_id: insertRes.insertedId,

&#x20; description: "Eliminacion de documento de prueba CRUD",

&#x20; status: "success",

&#x20; before: despues,

&#x20; after: null

});



print("Pruebas CRUD y registros en col\_logs completados.");

Cómo correrlos con mongoshBashmongosh "mongodb://<TU\_USUARIO\_ADMIN>:<TU\_CLAVE>@<IP\_O\_DOMINIO\_VPS>:40085/admin" --file mongodb/01\_users\_roles.js

mongosh "mongodb://<TU\_USUARIO\_ADMIN>:<TU\_CLAVE>@<IP\_O\_DOMINIO\_VPS>:40085/ecommerce\_nosql?authSource=admin" --file mongodb/02\_collections\_schemas.js

mongosh "mongodb://<TU\_USUARIO\_ADMIN>:<TU\_CLAVE>@<IP\_O\_DOMINIO\_VPS>:40085/ecommerce\_nosql?authSource=admin" --file mongodb/03\_seed\_data.js

mongosh "mongodb://<TU\_USUARIO\_ADMIN>:<TU\_CLAVE>@<IP\_O\_DOMINIO\_VPS>:40085/ecommerce\_nosql?authSource=admin" --file mongodb/04\_indexes.js

mongosh "mongodb://<TU\_USUARIO\_ADMIN>:<TU\_CLAVE>@<IP\_O\_DOMINIO\_VPS>:40085/ecommerce\_nosql?authSource=admin" --file mongodb/05\_views.js

mongosh "mongodb://<TU\_USUARIO\_ADMIN>:<TU\_CLAVE>@<IP\_O\_DOMINIO\_VPS>:40085/ecommerce







query ConsultaCruzadaEcommerce {

&#x20; # 1. Direcciones en MongoDB del usuario ID 3 

&#x20; addresses(idUser: 3) {

&#x20;   \_id

&#x20;   id\_user

&#x20;   nombre\_completo

&#x20;   calle

&#x20;   colonia

&#x20;   ciudad

&#x20;   estado

&#x20;   codigo\_postal

&#x20;   activa

&#x20; }



&#x20; # 2. Reseñas en MongoDB del producto ID 3 (My Melody - Peluche en MySQL tb\_products)

&#x20; reviews(idProduct: 3) {

&#x20;   \_id

&#x20;   id\_product

&#x20;   id\_user

&#x20;   titulo

&#x20;   rating

&#x20;   comentario

&#x20;   estado\_moderacion

&#x20; }



&#x20; # 3. Resumen estadístico de calificaciones (agregación en MongoDB)

&#x20; productsRatingSummary(minReviews: 1, orden: "total\_resenas", limit: 5) {

&#x20;   id\_product

&#x20;   promedio\_rating

&#x20;   total\_resenas

&#x20;   rating\_maximo

&#x20;   rating\_minimo

&#x20; }



&#x20; # 4. Vista de envíos activos en MongoDB

&#x20; activeShipmentsView(limit: 5) {

&#x20;   id\_order

&#x20;   id\_user

&#x20;   tracking\_number

&#x20;   paqueteria

&#x20;   estado

&#x20;   ciudad\_destino

&#x20; }

}

