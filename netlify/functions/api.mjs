// Netlify runs the backend through this file. Everywhere else backend/server.js starts it.
import { createRequire } from "node:module";
import { getStore } from "@netlify/blobs";

// Not `import`: Netlify would then leave the packages that the backend uses out of the upload.
const require = createRequire(import.meta.url);
const app = require("../../backend/app.js");
const db = require("../../backend/db.js");
const prepare = require("../../backend/prepare.js");
const files = require("../../backend/utils/files.js");

export const config = { path: ["/api/*", "/uploads/*"] };

// A function has no lasting disk, so files go to Netlify Blobs. Strong: a new photo shows at once.
const uploads = () => getStore({ name: "uploads", consistency: "strong" });
files.keepFilesIn({
  save: (key, buffer) => uploads().set(key, new Blob([buffer])),
  read: async (key) => {
    const file = await uploads().get(key, { type: "arrayBuffer" });
    return file && Buffer.from(file);
  },
  remove: (key) => uploads().delete(key),
});

// Express wants a real server, so it listens inside the function and each request is passed on to it.
const listening = new Promise((resolve, reject) => {
  const server = app.listen(0, "127.0.0.1", (error) => (error ? reject(error) : resolve(server.address().port)));
});

const SLEEP_MS = 30_000;
let lastRequest = Date.now();

const notReady = () => Response.json({ message: "The site is not ready. Try again in a minute." }, { status: 503 });

export default async (request, context) => {
  // Every copy of the function would make up its own secret, and logins would stop working at random.
  if (!process.env.JWT_SECRET) {
    console.error("JWT_SECRET is not set");
    return notReady();
  }
  try {
    await prepare();
  } catch (error) {
    console.error("Could not start:", error.code ?? "", error.message);
    return notReady();
  }
  // Between requests Netlify freezes the function, and the database hangs up meanwhile.
  if (Date.now() - lastRequest > SLEEP_MS) db.reconnect();
  lastRequest = Date.now();

  const { pathname, search } = new URL(request.url);
  const headers = new Headers(request.headers);
  for (const name of ["host", "connection", "content-length", "transfer-encoding", "expect"]) headers.delete(name);
  headers.set("x-forwarded-for", context.ip); // for the login limits; what the visitor sent is not trusted

  const hasBody = !["GET", "HEAD"].includes(request.method);
  const answer = await fetch(`http://127.0.0.1:${await listening}${pathname}${search}`, {
    method: request.method,
    headers,
    body: hasBody ? await request.arrayBuffer() : undefined,
    redirect: "manual",
  });
  const answerHeaders = new Headers(answer.headers);
  for (const name of ["connection", "keep-alive", "transfer-encoding"]) answerHeaders.delete(name);
  return new Response(answer.body, { status: answer.status, headers: answerHeaders });
};
