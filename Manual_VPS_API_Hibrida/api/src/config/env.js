const PORT = Number(process.env.PORT || process.env.API_PORT || 40088);

const PG_BASE = {
  host: process.env.PG_HOST || '5.183.9.45',
  port: Number(process.env.PG_PORT || 40080),
  database: process.env.POSTGRES_DB || 'db_40080',
};
// Usuario técnico de conexión (Nivel 1). Por defecto usa el owner/admin configurado
// y se hace SET LOCAL ROLE app_web/app_mobile por request para que db_user/current_user
// quede como el usuario técnico de conexión en tb_logs.
const PG = {
  ...PG_BASE,
  user: process.env.POSTGRES_USER || 'jhony40080',
  password: process.env.POSTGRES_PASSWORD || '40080!',
};
const PG_WEB = {
  ...PG_BASE,
  user: process.env.PG_WEB_USER || process.env.POSTGRES_USER || 'jhony40080',
  password: process.env.PG_WEB_PASSWORD || process.env.POSTGRES_PASSWORD || '40080!',
  role: process.env.PG_WEB_ROLE || 'app_web',
};
const PG_MOBILE = {
  ...PG_BASE,
  user: process.env.PG_MOBILE_USER || process.env.POSTGRES_USER || 'jhony40080',
  password: process.env.PG_MOBILE_PASSWORD || process.env.POSTGRES_PASSWORD || '40080!',
  role: process.env.PG_MOBILE_ROLE || 'app_mobile',
};

const MONGO_URI = process.env.MONGO_URI || 'mongodb://mongo_bitwatt:1234@5.183.9.45:40085/ecommerce_nosql?authSource=admin';
const MONGO_DB = process.env.MONGO_DB || process.env.MONGO_INITDB_DATABASE || 'ecommerce_nosql';
const JWT_SECRET = process.env.JWT_SECRET || 'utxj_hybrid_secret_change_me';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '8h';
const ROLES = ['superadmin', 'admin', 'seller', 'buyer', 'support', 'common','common_user', 'user_not_registered', 'user_not_registered','not_registered'];
module.exports = { PORT, PG, PG_WEB, PG_MOBILE, MONGO_URI, MONGO_DB, JWT_SECRET, JWT_EXPIRES_IN, ROLES };

