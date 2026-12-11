const PORT = Number(process.env.PORT || process.env.GRAPHQL_PORT || 40087);
const PG = {
  host: process.env.PG_HOST || '5.183.9.45',
  port: Number(process.env.PG_PORT || 40080),
  user: process.env.POSTGRES_USER || 'jhony40080',
  password: process.env.POSTGRES_PASSWORD || '40080!',
  database: process.env.POSTGRES_DB || 'db_40080',
};
const MONGO_URI = process.env.MONGO_URI || 'mongodb://mongo_bitwatt:1234@5.183.9.45:40085/ecommerce_nosql?authSource=admin';
const MONGO_DB = process.env.MONGO_DB || process.env.MONGO_INITDB_DATABASE || 'ecommerce_nosql';
const JWT_SECRET = process.env.JWT_SECRET || 'utxj_hybrid_secret_change_me';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '8h';
const ROLES = ['superadmin','admin','seller','buyer','support','common','not_registered'];
module.exports = { PORT, PG, MONGO_URI, MONGO_DB, JWT_SECRET, JWT_EXPIRES_IN, ROLES };
