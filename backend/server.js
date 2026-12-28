const path = require("path");
// cPanel may start this from another folder, so the file is named in full.
require("dotenv").config({ path: path.join(__dirname, "../.env"), quiet: true });

const app = require("./app");
const { connectDB } = require("./db");
const ensureAdmin = require("./utils/ensureAdmin");

const PORT = process.env.PORT || 3000;

connectDB()
  .then(ensureAdmin)
  .then(() => app.listen(PORT, () => console.log(`Server running on port ${PORT}`)))
  .catch((error) => {
    console.error("Could not start:", error.code === "ECONNREFUSED" ? "MySQL is not running at that address" : error.message);
    process.exit(1);
  });
