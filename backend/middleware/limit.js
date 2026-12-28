const { ipKeyGenerator, rateLimit } = require("express-rate-limit");
const { addAttempt } = require("../data/attempts");
const { httpError } = require("../utils/validate");

const HOUR = 60 * 60 * 1000;

// How often one account can do something that costs disk space, sends emails or reaches other people.
// Goes after `authenticate`.
const hourly = (name, max) => async (req, res, next) => {
  const { hits } = await addAttempt(`${name}:${req.user._id}`, HOUR);
  if (hits > max) throw httpError(429, "You did this too often in a short time. Try again in an hour.");
  next();
};

// Stops a flood from one address. High, because a whole campus can share one.
const everyRequest = rateLimit({
  windowMs: 60 * 1000,
  limit: 1000,
  standardHeaders: false,
  legacyHeaders: false,
  keyGenerator: (req) => (req.ip ? ipKeyGenerator(req.ip) : "unknown"),
  // Some hosts may not pass the visitor's address on. One count for everybody would lock everybody out.
  skip: (req) => !req.ip,
  message: { message: "Too many requests. Wait a minute." },
});

module.exports = { hourly, everyRequest };
