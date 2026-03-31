const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const PORT = process.env.PORT || 3000;
const HOST = process.env.HOST || "0.0.0.0";
const ROOT = __dirname;
const HTML_PATH = path.join(ROOT, "prank.html");
const DATA_DIR = path.join(ROOT, "data");
const ACCOUNTS_PATH = path.join(DATA_DIR, "accounts.json");

function ensureDataStore() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(ACCOUNTS_PATH)) {
    fs.writeFileSync(ACCOUNTS_PATH, JSON.stringify({ accounts: {} }, null, 2));
  }
}

function readAccounts() {
  ensureDataStore();
  try {
    const parsed = JSON.parse(fs.readFileSync(ACCOUNTS_PATH, "utf8"));
    return parsed && parsed.accounts ? parsed : { accounts: {} };
  } catch {
    return { accounts: {} };
  }
}

function writeAccounts(data) {
  ensureDataStore();
  fs.writeFileSync(ACCOUNTS_PATH, JSON.stringify(data, null, 2));
}

function normalizeEmail(email) {
  return String(email || "").trim().toLowerCase();
}

function hashPassword(password, salt) {
  return crypto.scryptSync(String(password || ""), salt, 64).toString("hex");
}

function verifyPassword(password, account) {
  const expected = Buffer.from(account.passwordHash, "hex");
  const actual = Buffer.from(hashPassword(password, account.salt), "hex");
  return expected.length === actual.length && crypto.timingSafeEqual(expected, actual);
}

function json(res, statusCode, payload) {
  res.writeHead(statusCode, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(payload));
}

function parseBody(req) {
  return new Promise((resolve, reject) => {
    let body = "";
    req.on("data", (chunk) => {
      body += chunk;
      if (body.length > 5_000_000) {
        reject(new Error("Payload too large"));
        req.destroy();
      }
    });
    req.on("end", () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch {
        reject(new Error("Invalid JSON body"));
      }
    });
    req.on("error", reject);
  });
}

async function handleApi(req, res) {
  if (req.method !== "POST") {
    return json(res, 405, { error: "Method not allowed" });
  }

  const body = await parseBody(req);
  const email = normalizeEmail(body.email);
  const password = String(body.password || "");

  if (!email || !password) {
    return json(res, 400, { error: "Email and password are required." });
  }

  const store = readAccounts();
  const account = store.accounts[email];

  if (req.url === "/api/auth") {
    if (!account) {
      const salt = crypto.randomBytes(16).toString("hex");
      store.accounts[email] = {
        email,
        salt,
        passwordHash: hashPassword(password, salt),
        save: null,
        createdAt: new Date().toISOString()
      };
      writeAccounts(store);
      return json(res, 200, { created: true, hasSave: false });
    }

    if (!verifyPassword(password, account)) {
      return json(res, 401, { error: "That password does not match this server account." });
    }

    return json(res, 200, { created: false, hasSave: Boolean(account.save) });
  }

  if (!account || !verifyPassword(password, account)) {
    return json(res, 401, { error: "Sign-in failed for this server account." });
  }

  if (req.url === "/api/save") {
    account.save = body.save || null;
    account.updatedAt = new Date().toISOString();
    writeAccounts(store);
    return json(res, 200, { ok: true });
  }

  if (req.url === "/api/save/load") {
    return json(res, 200, { save: account.save || null });
  }

  return json(res, 404, { error: "Unknown API route." });
}

function serveHtml(res) {
  const html = fs.readFileSync(HTML_PATH, "utf8");
  res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
  res.end(html);
}

const server = http.createServer(async (req, res) => {
  try {
    if (!req.url) {
      return serveHtml(res);
    }

    if (req.url.startsWith("/api/")) {
      await handleApi(req, res);
      return;
    }

    if (req.url === "/" || req.url === "/prank.html") {
      serveHtml(res);
      return;
    }

    if (req.url === "/health") {
      json(res, 200, { ok: true });
      return;
    }

    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Not found");
  } catch (error) {
    json(res, 500, { error: error.message || "Server error" });
  }
});

server.listen(PORT, HOST, () => {
  ensureDataStore();
  console.log(`PokeDeskPlay.com server running at http://${HOST}:${PORT}`);
});
