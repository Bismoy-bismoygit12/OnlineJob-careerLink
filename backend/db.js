const mysql = require("mysql2/promise");
const schema = require("./schema");

let pool;

// Either one address (Railway's MySQL service gives MYSQL_URL) or separate DB_ values.
// The defaults are WAMP's: root without a password on port 3306.
function settings() {
  const url = process.env.DATABASE_URL || process.env.MYSQL_URL;
  if (url) {
    const { hostname, port, username, password, pathname } = new URL(url);
    return {
      host: hostname,
      port: Number(port) || 3306,
      user: decodeURIComponent(username),
      password: decodeURIComponent(password),
      database: decodeURIComponent(pathname.slice(1)) || "careerlink",
    };
  }
  return {
    host: process.env.DB_HOST || "127.0.0.1",
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "",
    database: process.env.DB_NAME || "careerlink",
  };
}

async function createDatabaseIfMissing({ database, ...server }) {
  try {
    await (await mysql.createConnection({ database, ...server })).end();
  } catch (error) {
    if (error.code !== "ER_BAD_DB_ERROR") throw error;
    const connection = await mysql.createConnection(server);
    await connection.query("CREATE DATABASE IF NOT EXISTS ?? CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci", [database]);
    await connection.end();
  }
}

function connectionOptions() {
  const options = settings();
  // MySQL 8.4 and later hand over a key at login, which the driver only accepts over TLS by default.
  // Railway's private network is encrypted already and closed to others.
  if (options.host.endsWith(".railway.internal")) options.allowPublicKeyRetrieval = true;
  // A database elsewhere on the internet needs an encrypted connection. TiDB Cloud accepts nothing else.
  if (process.env.DB_SSL === "true" || options.host.endsWith(".tidbcloud.com")) options.ssl = { minVersion: "TLSv1.2" };
  return options;
}

function openPool() {
  pool = mysql.createPool({
    ...connectionOptions(),
    charset: "utf8mb4_unicode_ci",
    timezone: "Z", // times are stored in UTC
    dateStrings: ["DATE"],
    decimalNumbers: true,
    connectionLimit: 10,
    // Closes connections after a minute without use. Hosted databases drop idle ones, and on
    // Railway's Free plan the site can only sleep, and save credit, once they are closed.
    maxIdle: 5,
    idleTimeout: 60000,
  });
  // WAMP can be set up to cut off values that are too long; strict mode refuses them instead.
  pool.pool.on("connection", (connection) =>
    connection.query("SET SESSION sql_mode = 'STRICT_TRANS_TABLES,NO_ENGINE_SUBSTITUTION'")
  );
}

// Drops connections that may have died while the server was asleep.
function reconnect() {
  pool.end().catch(() => {});
  openPool();
}

async function connectDB() {
  const options = connectionOptions();
  await createDatabaseIfMissing(options);
  await pool?.end(); // left over from a start that failed
  openPool();
  for (const statement of schema) await pool.query(statement);
  console.log(`Connected to MySQL database "${options.database}" at ${options.host}:${options.port}`);
}

const query = async (sql, params) => (await pool.query(sql, params))[0];
const one = async (sql, params) => (await query(sql, params))[0];

// Runs `work` with its own query function; everything is undone if it throws.
async function transaction(work) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const result = await work(async (sql, params) => (await connection.query(sql, params))[0]);
    await connection.commit();
    return result;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

module.exports = { connectDB, reconnect, query, one, transaction };
