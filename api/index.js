// Vercel runs the backend through this file. Everywhere else backend/server.js starts it.
const app = require("../backend/app");
const prepare = require("../backend/prepare");

module.exports = async (req, res) => {
  try {
    await prepare();
  } catch (error) {
    console.error("Could not start:", error.code ?? "", error.message);
    res.statusCode = 503;
    res.setHeader("Content-Type", "application/json");
    return res.end(JSON.stringify({ message: "The site is not ready. Try again in a minute." }));
  }
  app(req, res);
};
