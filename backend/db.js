const { attachDatabasePool } = require("@vercel/functions");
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

// Hosted databases such as TiDB Cloud only accept encrypted connections.
const ssl = () => (process.env.DB_SSL === "true" ? { minVersion: "TLSv1.2" } : undefined);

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

async function connectDB() {
  const options = { ...settings(), ssl: ssl() };
  await createDatabaseIfMissing(options);
  await pool?.end(); // left over from a start that failed
  pool = mysql.createPool({
    ...options,
    charset: "utf8mb4_unicode_ci",
    timezone: "Z", // times are stored in UTC
    dateStrings: ["DATE"],
    decimalNumbers: true,
    connectionLimit: 10,
  });
  // WAMP can be set up to cut off values that are too long; strict mode refuses them instead.
  pool.pool.on("connection", (connection) =>
    connection.query("SET SESSION sql_mode = 'STRICT_TRANS_TABLES,NO_ENGINE_SUBSTITUTION'")
  );
  attachDatabasePool(pool.pool); // on Vercel, closes idle connections before a server sleeps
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

module.exports = { connectDB, query, one, transaction };
