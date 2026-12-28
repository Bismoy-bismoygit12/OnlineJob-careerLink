const { one, query } = require("../db");
const { open } = require("../utils/secretBox");
const { httpError } = require("../utils/validate");

// Google's Gemini API. The admin enters the key and the model in the panel.
const TIMEOUT = 60000;

const findSettings = () => one("SELECT * FROM ai_settings WHERE id = 1");
const aiReady = async () => {
  const row = await findSettings();
  return Boolean(row && open(row.secrets));
};

// `reason` is for the admin, the message for whoever pressed the button.
const failure = (message, reason) => Object.assign(httpError(503, message), { reason });
const BROKEN = "The AI is not working right now. You can still write the text yourself.";

async function ask({ model, apiKey }, { system, prompt, schema }) {
  let response, data;
  try {
    response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: { maxOutputTokens: 8192, responseFormat: { text: { mimeType: "APPLICATION_JSON", schema } } },
        store: false, // Google keeps no log of the request in the project
      }),
      signal: AbortSignal.timeout(TIMEOUT),
    });
    data = await response.json();
  } catch (error) {
    if (error.name === "TimeoutError") throw failure("The AI took too long. Try again.", "No answer within a minute");
    throw failure(BROKEN, error.cause?.code || error.message);
  }

  if (!response.ok) {
    const { message = "", details = [] } = data.error ?? {};
    const reason = `${response.status}: ${message}`;
    if (response.status === 429) {
      const daily = details.some((d) => d.violations?.some((v) => /PerDay/i.test(v.quotaId)));
      throw failure(
        daily
          ? "The AI has reached its limit for today. Try again tomorrow, or write the text yourself."
          : "The AI is busy. Wait a minute and try again.",
        reason
      );
    }
    if (response.status === 503) throw failure("The AI is busy. Wait a minute and try again.", reason);
    throw failure(BROKEN, reason);
  }

  const answer = data.candidates?.[0];
  const text = (answer?.content?.parts ?? []).filter((p) => !p.thought).map((p) => p.text ?? "").join("");
  try {
    if (answer.finishReason !== "STOP") throw new Error();
    return JSON.parse(text);
  } catch {
    const why = data.promptFeedback?.blockReason ?? answer?.finishReason ?? "empty";
    throw failure("The AI could not write this. Change your notes a little and try again.", `No usable answer (${why})`);
  }
}

// Returns JSON that follows `schema`, and records how it went for the admin panel.
async function askAi(request) {
  const row = await findSettings();
  const secrets = row && open(row.secrets);
  if (!secrets) throw httpError(400, "The AI is not set up yet");
  let problem = "";
  try {
    return await ask({ model: row.model, ...secrets }, request);
  } catch (error) {
    problem = (error.reason ?? error.message).replaceAll(secrets.apiKey, "***").slice(0, 400);
    throw Object.assign(error, { reason: problem });
  } finally {
    await query("UPDATE ai_settings SET last_used_at = ?, last_error = ? WHERE id = 1", [new Date(), problem]);
  }
}

module.exports = { aiReady, askAi, findSettings };
