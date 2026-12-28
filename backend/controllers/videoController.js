const { query } = require("../db");
const { open, seal } = require("../utils/secretBox");
const { httpError, text } = require("../utils/validate");
const { checkVideo, findSettings } = require("../video");

// LiveKit shows its address as wss://; https:// is the same place. Browsers refuse ws:// on a secure site.
function serverAddress(value) {
  let url;
  try {
    url = new URL(text(value, "Server URL"));
  } catch {
    throw httpError(400, "Server URL is not valid. It looks like wss://your-project.livekit.cloud");
  }
  const local = ["localhost", "127.0.0.1"].includes(url.hostname);
  const secure = ["wss:", "https:"].includes(url.protocol);
  if (!secure && !(local && ["ws:", "http:"].includes(url.protocol))) throw httpError(400, "Server URL must start with wss://");
  return `${secure ? "wss" : "ws"}://${url.host}`;
}

const key = (value, label) => {
  const clean = text(value, label);
  if (!/^[\x21-\x7e]+$/.test(clean)) throw httpError(400, `${label} is not valid`);
  return clean;
};

// The keys never leave the server; the panel only learns whether they can be read.
const getVideoSettings = async (req, res) => {
  const row = await findSettings();
  res.json(
    row
      ? { serverUrl: row.server_url, needsKey: open(row.secrets) === null, lastCheckedAt: row.last_checked_at, lastError: row.last_error }
      : null
  );
};

const saveVideoSettings = async (req, res) => {
  const { serverUrl, apiKey, apiSecret } = req.body || {};
  const address = serverAddress(serverUrl);
  const row = await findSettings();
  const saved = row && open(row.secrets);
  // Leaving both empty keeps the saved pair. A key only works with its own secret, so they change together.
  const secrets =
    saved && !apiKey && !apiSecret ? saved : { apiKey: key(apiKey, "API key"), apiSecret: key(apiSecret, "API secret") };
  await query("REPLACE INTO video_settings SET ?", [{ id: 1, server_url: address, secrets: seal(secrets), last_error: "" }]);
  res.json({ message: "Video settings saved" });
};

const testVideo = async (req, res) => {
  await checkVideo();
  res.json({ message: "LiveKit works" });
};

const deleteVideoSettings = async (req, res) => {
  await query("DELETE FROM video_settings");
  res.json({ message: "LiveKit keys deleted" });
};

module.exports = { getVideoSettings, saveVideoSettings, testVideo, deleteVideoSettings };
