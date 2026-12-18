import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 4173;
const RATINGS_PATH = path.join(__dirname, "data", "ratings.json");
const SESSION_COOKIE = "marginalia_session";
const SESSION_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
};

const VALID_BOOK_IDS = new Set([
  "electric-shamans",
  "children-of-time",
  "half-blood-prince",
  "fourth-wing",
  "piranesi",
  "babel",
  "fifth-season",
]);

/* --------------------------------------------------------------------------
   Role-Based User Store & Session Management (Backend-Enforced RBAC)
   -------------------------------------------------------------------------- */
function hashPassword(password, salt) {
  return crypto.scryptSync(password, salt, 64).toString("hex");
}

function createUserRecord(username, password, role) {
  const salt = crypto.randomBytes(16).toString("hex");
  return {
    username,
    role,
    salt,
    passwordHash: hashPassword(password, salt),
  };
}

// Configure passwords via environment variables in production.
// Local defaults are provided for development & role verification.
const USERS = new Map([
  [
    "admin",
    createUserRecord("admin", process.env.ADMIN_PASSWORD || "marginalia-admin", "admin"),
  ],
  [
    "reader",
    createUserRecord("reader", process.env.MEMBER_PASSWORD || "marginalia-reader", "member"),
  ],
]);

// Server-side session store: Map<token, { username, role, expiresAt }>
const sessions = new Map();

function verifyPassword(user, candidate) {
  const candidateHash = Buffer.from(hashPassword(candidate, user.salt), "hex");
  const storedHash = Buffer.from(user.passwordHash, "hex");
  if (candidateHash.length !== storedHash.length) return false;
  return crypto.timingSafeEqual(candidateHash, storedHash);
}

function parseCookies(req) {
  const header = req.headers.cookie || "";
  const cookies = {};
  for (const part of header.split(";")) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) cookies[key] = decodeURIComponent(val);
  }
  return cookies;
}

function getSession(req) {
  const cookies = parseCookies(req);
  const token = cookies[SESSION_COOKIE];
  if (!token) return null;
  const session = sessions.get(token);
  if (!session) return null;
  if (Date.now() > session.expiresAt) {
    sessions.delete(token);
    return null;
  }
  return { token, ...session };
}

function requireAdmin(req, res) {
  const session = getSession(req);
  if (!session) {
    sendJson(res, 401, {
      error: "Authentication required. Only administrators can submit or modify book ratings.",
    });
    return null;
  }
  if (session.role !== "admin") {
    sendJson(res, 403, {
      error: "Forbidden. Admin access is required to submit or modify book ratings.",
    });
    return null;
  }
  return session;
}

/* --------------------------------------------------------------------------
   Ratings Persistence Helpers
   -------------------------------------------------------------------------- */
function readRatings() {
  try {
    const raw = fs.readFileSync(RATINGS_PATH, "utf8");
    const parsed = JSON.parse(raw);
    return typeof parsed === "object" && parsed !== null ? parsed : {};
  } catch {
    return {};
  }
}

function writeRatings(ratings) {
  fs.mkdirSync(path.dirname(RATINGS_PATH), { recursive: true });
  fs.writeFileSync(RATINGS_PATH, JSON.stringify(ratings, null, 2) + "\n", "utf8");
}

function parseAndValidateRating(value) {
  const num = Number(value);
  if (!Number.isFinite(num) || num < 1 || num > 5) return null;
  return Math.round(num * 10) / 10;
}

/* --------------------------------------------------------------------------
   HTTP Helpers
   -------------------------------------------------------------------------- */
function sendJson(res, statusCode, payload, extraHeaders = {}) {
  res.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    ...extraHeaders,
  });
  res.end(JSON.stringify(payload));
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = "";
    req.on("data", (chunk) => {
      raw += chunk;
      if (raw.length > 65536) {
        reject(new Error("Payload too large"));
        req.destroy();
      }
    });
    req.on("end", () => {
      if (!raw.trim()) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error("Invalid JSON"));
      }
    });
    req.on("error", reject);
  });
}

/* --------------------------------------------------------------------------
   API Route Handler
   -------------------------------------------------------------------------- */
async function handleApi(req, res, pathname) {
  const method = (req.method || "GET").toUpperCase();

  // GET /api/auth/me — Current session & role
  if (pathname === "/api/auth/me" && method === "GET") {
    const session = getSession(req);
    if (!session) {
      return sendJson(res, 200, { authenticated: false, user: null });
    }
    return sendJson(res, 200, {
      authenticated: true,
      user: { username: session.username, role: session.role },
    });
  }

  // POST /api/auth/login — Authenticate user & establish HttpOnly session
  if (pathname === "/api/auth/login" && method === "POST") {
    let body;
    try {
      body = await readJsonBody(req);
    } catch {
      return sendJson(res, 400, { error: "Invalid request payload." });
    }

    const username = String(body.username || "").trim().toLowerCase();
    const password = String(body.password || "");
    const user = USERS.get(username);

    if (!user || !verifyPassword(user, password)) {
      return sendJson(res, 401, { error: "Invalid username or password." });
    }

    const token = crypto.randomBytes(32).toString("hex");
    sessions.set(token, {
      username: user.username,
      role: user.role,
      expiresAt: Date.now() + SESSION_TTL_MS,
    });

    const cookieHeader = `${SESSION_COOKIE}=${encodeURIComponent(token)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${Math.floor(SESSION_TTL_MS / 1000)}`;
    return sendJson(
      res,
      200,
      {
        authenticated: true,
        user: { username: user.username, role: user.role },
      },
      { "Set-Cookie": cookieHeader }
    );
  }

  // POST /api/auth/logout — Clear session
  if (pathname === "/api/auth/logout" && method === "POST") {
    const session = getSession(req);
    if (session) sessions.delete(session.token);
    const clearCookie = `${SESSION_COOKIE}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0`;
    return sendJson(res, 200, { authenticated: false, user: null }, { "Set-Cookie": clearCookie });
  }

  // GET /api/ratings — Public read-only access to all book ratings
  if (pathname === "/api/ratings" && method === "GET") {
    return sendJson(res, 200, { ratings: readRatings() });
  }

  // POST /api/ratings — Admin-only submit/update rating
  if (pathname === "/api/ratings" && method === "POST") {
    const admin = requireAdmin(req, res);
    if (!admin) return;

    let body;
    try {
      body = await readJsonBody(req);
    } catch {
      return sendJson(res, 400, { error: "Invalid JSON payload." });
    }

    const bookId = String(body.bookId || "").trim();
    if (!VALID_BOOK_IDS.has(bookId)) {
      return sendJson(res, 404, { error: "Unknown book ID." });
    }

    const rating = parseAndValidateRating(body.rating);
    if (rating === null) {
      return sendJson(res, 400, { error: "Rating must be a number between 1.0 and 5.0." });
    }

    const ratings = readRatings();
    ratings[bookId] = rating;
    writeRatings(ratings);

    return sendJson(res, 200, {
      bookId,
      rating: rating.toFixed(1),
      ratings,
      updatedBy: admin.username,
    });
  }

  // PUT / DELETE /api/ratings/:bookId — Admin-only modify or delete rating
  const ratingMatch = pathname.match(/^\/api\/ratings\/([a-z0-9-]+)$/);
  if (ratingMatch) {
    const bookId = ratingMatch[1];

    if (method === "GET") {
      const ratings = readRatings();
      if (!VALID_BOOK_IDS.has(bookId)) {
        return sendJson(res, 404, { error: "Unknown book ID." });
      }
      return sendJson(res, 200, { bookId, rating: ratings[bookId] ?? null });
    }

    if (method === "PUT" || method === "PATCH") {
      const admin = requireAdmin(req, res);
      if (!admin) return;

      if (!VALID_BOOK_IDS.has(bookId)) {
        return sendJson(res, 404, { error: "Unknown book ID." });
      }

      let body;
      try {
        body = await readJsonBody(req);
      } catch {
        return sendJson(res, 400, { error: "Invalid JSON payload." });
      }

      const rating = parseAndValidateRating(body.rating);
      if (rating === null) {
        return sendJson(res, 400, { error: "Rating must be a number between 1.0 and 5.0." });
      }

      const ratings = readRatings();
      ratings[bookId] = rating;
      writeRatings(ratings);

      return sendJson(res, 200, {
        bookId,
        rating: rating.toFixed(1),
        ratings,
        updatedBy: admin.username,
      });
    }

    if (method === "DELETE") {
      const admin = requireAdmin(req, res);
      if (!admin) return;

      if (!VALID_BOOK_IDS.has(bookId)) {
        return sendJson(res, 404, { error: "Unknown book ID." });
      }

      const ratings = readRatings();
      delete ratings[bookId];
      writeRatings(ratings);

      return sendJson(res, 200, {
        bookId,
        deleted: true,
        ratings,
        updatedBy: admin.username,
      });
    }
  }

  return sendJson(res, 404, { error: "API endpoint not found." });
}

/* --------------------------------------------------------------------------
   HTTP Server (API + Static Assets)
   -------------------------------------------------------------------------- */
const server = http.createServer((req, res) => {
  const cleanUrl = (req.url || "/").split("?")[0];

  if (cleanUrl.startsWith("/api/")) {
    handleApi(req, res, cleanUrl).catch(() => {
      sendJson(res, 500, { error: "Internal server error." });
    });
    return;
  }

  // Block direct static access to private server/data files
  if (cleanUrl === "/server.mjs" || cleanUrl.startsWith("/data/")) {
    res.writeHead(403, { "Content-Type": "text/plain" });
    res.end("Forbidden");
    return;
  }

  const relativePath = cleanUrl === "/" ? "index.html" : cleanUrl.replace(/^\/+/, "");
  const filePath = path.resolve(__dirname, relativePath);

  if (!filePath.startsWith(__dirname)) {
    res.writeHead(403, { "Content-Type": "text/plain" });
    res.end("Forbidden");
    return;
  }

  fs.readFile(filePath, (err, content) => {
    if (err) {
      res.writeHead(404, { "Content-Type": "text/plain" });
      res.end("Not found");
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, { "Content-Type": MIME_TYPES[ext] || "application/octet-stream" });
    res.end(content);
  });
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`Marginalia Book Club running at http://127.0.0.1:${PORT}`);
});
