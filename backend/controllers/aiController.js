const { askAi, findSettings } = require("../ai");
const { query } = require("../db");
const { open, seal } = require("../utils/secretBox");
const { httpError, text } = require("../utils/validate");

// The key never leaves the server; the panel only learns whether it can be read.
const getAiSettings = async (req, res) => {
  const row = await findSettings();
  res.json(
    row
      ? { model: row.model, needsKey: open(row.secrets) === null, lastUsedAt: row.last_used_at, lastError: row.last_error }
      : null
  );
};

const saveAiSettings = async (req, res) => {
  const { model, apiKey } = req.body || {};
  const name = text(model, "Model", { max: 100 });
  if (!/^[\w.-]+$/.test(name)) throw httpError(400, "Model is not valid");
  const row = await findSettings();
  const saved = row && open(row.secrets);
  // An empty key keeps the saved one
  const key = apiKey || !saved ? text(apiKey, "API key") : saved.apiKey;
  if (!/^[\x21-\x7e]+$/.test(key)) throw httpError(400, "API key is not valid");
  await query("REPLACE INTO ai_settings SET ?", [{ id: 1, model: name, secrets: seal({ apiKey: key }), last_error: "" }]);
  res.json({ message: "AI settings saved" });
};

const testAi = async (req, res) => {
  try {
    await askAi({
      system: "Answer in the requested format.",
      prompt: "Say hello.",
      schema: { type: "object", properties: { greeting: { type: "string" } }, required: ["greeting"] },
    });
  } catch (error) {
    throw error.reason ? httpError(400, `Gemini did not answer. ${error.reason}`) : error;
  }
  res.json({ message: "The AI works" });
};

const deleteAiSettings = async (req, res) => {
  await query("DELETE FROM ai_settings");
  res.json({ message: "AI key deleted" });
};

module.exports = { getAiSettings, saveAiSettings, testAi, deleteAiSettings };
