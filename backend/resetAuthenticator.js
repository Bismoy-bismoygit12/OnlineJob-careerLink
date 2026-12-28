// For a lost phone: npm run admin:reset-authenticator
// The next admin login then shows a new QR code.
require("dotenv").config({ quiet: true });
const { connectDB, query } = require("./db");

connectDB()
  .then(() => query("DELETE FROM admin_authenticators"))
  .then(() => {
    console.log("Authenticator removed. Log in at /admin to set up a new one.");
    process.exit(0);
  })
  .catch((error) => {
    console.error("Could not reset:", error.message);
    process.exit(1);
  });
