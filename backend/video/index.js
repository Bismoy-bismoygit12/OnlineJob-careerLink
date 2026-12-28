const jwt = require("jsonwebtoken");
const { one, query } = require("../db");
const { open } = require("../utils/secretBox");
const { httpError } = require("../utils/validate");

// Video calls run on a LiveKit server, LiveKit Cloud or your own. The admin enters its address and keys in the panel.
// Tokens: https://docs.livekit.io/frontends/reference/tokens-grants/
const TIMEOUT = 15000;

const findSettings = () => one("SELECT * FROM video_settings WHERE id = 1");
const videoReady = async () => {
  const row = await findSettings();
  return Boolean(row && open(row.secrets));
};

const sign = ({ apiKey, apiSecret }, claims) =>
  jwt.sign(claims, apiSecret, { algorithm: "HS256", issuer: apiKey, expiresIn: "1h" });

// What the browser needs to enter one room. LiveKit lets each identity in once, so a second tab replaces the first.
async function joinRoom({ room, identity, name }) {
  const row = await findSettings();
  const secrets = row && open(row.secrets);
  if (!secrets) throw httpError(503, "Video calls are not set up right now. Contact the other side another way.");
  return { serverUrl: row.server_url, token: sign(secrets, { sub: identity, name, video: { room, roomJoin: true } }) };
}

// Asks LiveKit for its rooms, which only works when the address, key and secret belong together.
async function checkVideo() {
  const row = await findSettings();
  const secrets = row && open(row.secrets);
  if (!secrets) throw httpError(400, "Enter the LiveKit keys first");
  let problem = "";
  try {
    const response = await fetch(`${row.server_url.replace(/^ws/, "http")}/twirp/livekit.RoomService/ListRooms`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${sign(secrets, { video: { roomList: true } })}` },
      body: "{}",
      signal: AbortSignal.timeout(TIMEOUT),
    });
    const answer = await response.text();
    if ([401, 403].includes(response.status)) problem = "The API key or secret is wrong, or belongs to another project";
    else if (!response.ok) problem = `${response.status}: ${answer}`;
    else if (!answer.startsWith("{")) problem = "That address is not a LiveKit server";
  } catch (error) {
    problem = error.name === "TimeoutError" ? "No answer from that address" : error.cause?.code || error.message;
  }
  problem = problem.replaceAll(secrets.apiSecret, "***").slice(0, 400);
  await query("UPDATE video_settings SET last_checked_at = ?, last_error = ? WHERE id = 1", [new Date(), problem]);
  if (problem) throw httpError(400, `LiveKit did not accept this. ${problem}`);
}

module.exports = { checkVideo, findSettings, joinRoom, videoReady };
