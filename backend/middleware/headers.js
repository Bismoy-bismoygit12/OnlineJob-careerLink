const { findSettings } = require("../video");

// What browsers may do with every answer of this site
function headers(req, res, next) {
  res.set({
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Permissions-Policy": "camera=(self), microphone=(self), display-capture=(self), geolocation=(), payment=(), usb=()",
    "Cross-Origin-Resource-Policy": "same-origin",
    // Browsers ignore this on http, so it does nothing on your own computer
    "Strict-Transport-Security": "max-age=31536000",
  });
  next();
}

// The video server, the only other place the pages talk to
async function videoSources() {
  const row = await findSettings().catch(() => null);
  if (!row) return [];
  const { protocol, host, hostname } = new URL(row.server_url);
  // LiveKit Cloud moves calls between its own servers
  const place = hostname.endsWith(".livekit.cloud") ? "*.livekit.cloud" : host;
  return protocol === "wss:" ? [`wss://${place}`, `https://${place}`] : [`ws://${place}`, `http://${place}`];
}

// For the pages. Only this site's own code runs, even if someone finds a way to put a script into a page.
// `scripts` are the hashes of the scripts written inside the page itself.
async function contentPolicy(scripts) {
  const connect = ["'self'", ...(await videoSources())].join(" ");
  return [
    "default-src 'self'",
    ["script-src 'self'", ...scripts].join(" "),
    "style-src 'self'",
    "img-src 'self' data: blob:",
    "media-src 'self' blob:",
    "font-src 'self' data:",
    `connect-src ${connect}`,
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; ");
}

module.exports = { headers, contentPolicy };
