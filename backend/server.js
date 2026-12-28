require("dotenv").config({ quiet: true });

const app = require("./app");
const prepare = require("./prepare");

const PORT = process.env.PORT || 3000;

prepare()
  .then(() => app.listen(PORT, () => console.log(`Server running on port ${PORT}`)))
  .catch((error) => {
    console.error("Could not start:", error.code === "ECONNREFUSED" ? "MySQL is not running at that address" : error.message);
    process.exit(1);
  });
