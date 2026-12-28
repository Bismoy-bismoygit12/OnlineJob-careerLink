const { connectDB } = require("./db");
const ensureAdmin = require("./utils/ensureAdmin");

let ready;

// Connects the database and sets up the admin, once. After a failure the next call tries again.
module.exports = () => {
  ready ??= connectDB()
    .then(ensureAdmin)
    .catch((error) => {
      ready = undefined;
      throw error;
    });
  return ready;
};
