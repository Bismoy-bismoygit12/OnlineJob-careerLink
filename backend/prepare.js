const { connectDB } = require("./db");
const ensureAdmin = require("./utils/ensureAdmin");

async function start() {
  // Each server would make up its own secret, and logins would stop working at random.
  if (process.env.VERCEL && !process.env.JWT_SECRET) throw new Error("JWT_SECRET is not set");
  await connectDB();
  await ensureAdmin();
}

let ready;

// Connects the database and sets up the admin, once. After a failure the next call tries again.
module.exports = () => {
  ready ??= start().catch((error) => {
    ready = undefined;
    throw error;
  });
  return ready;
};
