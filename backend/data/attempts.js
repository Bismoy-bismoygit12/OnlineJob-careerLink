const { one, query } = require("../db");

// Counts tries within a time window. Kept in the database because a host such as cPanel
// stops the site when it is quiet and can run several copies, each with its own memory.
async function addAttempt(name, windowMs) {
  const now = new Date();
  const resetAt = new Date(now.getTime() + windowMs);
  // MySQL sets the columns in this order, so `hits` still sees the old reset_at.
  await query(
    `INSERT INTO attempts (name, hits, reset_at) VALUES (?, 1, ?)
     ON DUPLICATE KEY UPDATE hits = IF(reset_at <= ?, 1, hits + 1), reset_at = IF(reset_at <= ?, ?, reset_at)`,
    [name, resetAt, now, now, resetAt]
  );
  if (Math.random() < 0.01) await query("DELETE FROM attempts WHERE reset_at <= ?", [now]);
  const row = await one("SELECT hits, reset_at FROM attempts WHERE name = ?", [name]);
  return { hits: row?.hits ?? 1, resetAt: row?.reset_at ?? resetAt };
}

// Gives one try back
const undoAttempt = (name) => query("UPDATE attempts SET hits = hits - 1 WHERE name = ? AND hits > 0", [name]);

const clearAttempts = (name) => query("DELETE FROM attempts WHERE name = ?", [name]);

// For express-rate-limit
class AttemptStore {
  prefix = "ip:";
  init({ windowMs }) {
    this.windowMs = windowMs;
  }
  async increment(key) {
    const { hits, resetAt } = await addAttempt(this.prefix + key, this.windowMs);
    return { totalHits: hits, resetTime: resetAt };
  }
  decrement(key) {
    return undoAttempt(this.prefix + key);
  }
  resetKey(key) {
    return clearAttempts(this.prefix + key);
  }
}

module.exports = { addAttempt, undoAttempt, clearAttempts, AttemptStore };
