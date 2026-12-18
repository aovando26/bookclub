/**
 * MARGINALIA BOOK CLUB — NETLIFY SERVERLESS RBAC RATINGS API
 * Mirrors `server.mjs` for production deployment on Netlify Functions v2,
 * using HMAC-signed HttpOnly session cookies and Netlify Blobs persistence.
 */

import crypto from "node:crypto";
import { getStore } from "@netlify/blobs";

const SESSION_COOKIE = "marginalia_session";
const SESSION_TTL_SECONDS = 60 * 60 * 12; // 12 hours

const DEFAULT_RATINGS = {
  "electric-shamans": 4.7,
  "children-of-time": 4.8,
  "half-blood-prince": 4.9,
  "fourth-wing": 4.6,
  piranesi: 4.9,
  babel: 4.8,
  "fifth-season": 4.9,
};

const VALID_BOOK_IDS = new Set(Object.keys(DEFAULT_RATINGS));

function getSecret() {
  return (
    process.env.SESSION_SECRET ||
    process.env.ADMIN_PASSWORD ||
    "marginalia-dev-session-secret-change-in-netlify-env"
  );
}

function getUsers() {
  return {
    admin: {
      username: "admin",
      role: "admin",
      password: process.env.ADMIN_PASSWORD || "marginalia-admin",
    },
    reader: {
      username: "reader",
      role: "member",
      password: process.env.MEMBER_PASSWORD || "marginalia-reader",
    },
  };
}

function safeEqual(a, b) {
  const bufA = Buffer.from(String(a));
  const bufB = Buffer.from(String(b));
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function signSession(payload) {
  const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = crypto
    .createHmac("sha256", getSecret())
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

function verifySession(token) {
  if (!token || !token.includes(".")) return null;
  const [encoded, sig] = token.split(".");
  if (!encoded || !sig) return null;
  const expectedSig = crypto
    .createHmac("sha256", getSecret())
    .update(encoded)
    .digest("base64url");
  if (!safeEqual(sig, expectedSig)) return null;

  try {
    const payload = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8"));
    if (!payload.exp || Date.now() > payload.exp) return null;
    if (!payload.username || !payload.role) return null;
    return payload;
  } catch {
    return null;
  }
}

function parseCookies(cookieHeader) {
  const cookies = {};
  if (!cookieHeader) return cookies;
  for (const part of cookieHeader.split(";")) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) cookies[key] = decodeURIComponent(val);
  }
  return cookies;
}

function getSession(req) {
  const cookies = parseCookies(req.headers.get("cookie") || "");
  return verifySession(cookies[SESSION_COOKIE]);
}

function jsonResponse(status, body, extraHeaders = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...extraHeaders,
    },
  });
}

function requireAdmin(req) {
  const session = getSession(req);
  if (!session) {
    return {
      errorResponse: jsonResponse(401, {
        error: "Authentication required. Only administrators can submit or modify book ratings.",
      }),
    };
  }
  if (session.role !== "admin") {
    return {
      errorResponse: jsonResponse(403, {
        error: "Forbidden. Admin access is required to submit or modify book ratings.",
      }),
    };
  }
  return { session };
}

async function readRatings() {
  try {
    const store = getStore("marginalia-ratings");
    const saved = await store.get("ratings", { type: "json" });
    if (saved && typeof saved === "object") {
      return { ...DEFAULT_RATINGS, ...saved };
    }
  } catch {
    // Fallback to defaults if Blobs is unavailable
  }
  return { ...DEFAULT_RATINGS };
}

async function writeRatings(ratings) {
  const store = getStore("marginalia-ratings");
  await store.setJSON("ratings", ratings);
}

function parseRating(value) {
  const num = Number(value);
  if (!Number.isFinite(num) || num < 1 || num > 5) return null;
  return Math.round(num * 10) / 10;
}

export default async (req) => {
  const url = new URL(req.url);
  const pathname = url.pathname;
  const method = req.method.toUpperCase();
  const isHttps = url.protocol === "https:";
  const secureAttr = isHttps ? "; Secure" : "";

  // GET /api/auth/me
  if (pathname === "/api/auth/me" && method === "GET") {
    const session = getSession(req);
    if (!session) return jsonResponse(200, { authenticated: false, user: null });
    return jsonResponse(200, {
      authenticated: true,
      user: { username: session.username, role: session.role },
    });
  }

  // POST /api/auth/login
  if (pathname === "/api/auth/login" && method === "POST") {
    let body;
    try {
      body = await req.json();
    } catch {
      return jsonResponse(400, { error: "Invalid request payload." });
    }

    const username = String(body.username || "").trim().toLowerCase();
    const password = String(body.password || "");
    const users = getUsers();
    const user = users[username];

    if (!user || !safeEqual(password, user.password)) {
      return jsonResponse(401, { error: "Invalid username or password." });
    }

    const token = signSession({
      username: user.username,
      role: user.role,
      exp: Date.now() + SESSION_TTL_SECONDS * 1000,
    });

    const cookie = `${SESSION_COOKIE}=${encodeURIComponent(token)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${SESSION_TTL_SECONDS}${secureAttr}`;
    return jsonResponse(
      200,
      { authenticated: true, user: { username: user.username, role: user.role } },
      { "Set-Cookie": cookie }
    );
  }

  // POST /api/auth/logout
  if (pathname === "/api/auth/logout" && method === "POST") {
    const clearCookie = `${SESSION_COOKIE}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0${secureAttr}`;
    return jsonResponse(200, { authenticated: false, user: null }, { "Set-Cookie": clearCookie });
  }

  // GET /api/ratings (Public read-only)
  if (pathname === "/api/ratings" && method === "GET") {
    return jsonResponse(200, { ratings: await readRatings() });
  }

  // POST /api/ratings (Admin-only)
  if (pathname === "/api/ratings" && method === "POST") {
    const { session, errorResponse } = requireAdmin(req);
    if (errorResponse) return errorResponse;

    let body;
    try {
      body = await req.json();
    } catch {
      return jsonResponse(400, { error: "Invalid JSON payload." });
    }

    const bookId = String(body.bookId || "").trim();
    if (!VALID_BOOK_IDS.has(bookId)) {
      return jsonResponse(404, { error: "Unknown book ID." });
    }

    const rating = parseRating(body.rating);
    if (rating === null) {
      return jsonResponse(400, { error: "Rating must be a number between 1.0 and 5.0." });
    }

    const ratings = await readRatings();
    ratings[bookId] = rating;
    await writeRatings(ratings);

    return jsonResponse(200, {
      bookId,
      rating: rating.toFixed(1),
      ratings,
      updatedBy: session.username,
    });
  }

  // GET / PUT / PATCH / DELETE /api/ratings/:bookId
  const match = pathname.match(/^\/api\/ratings\/([a-z0-9-]+)$/);
  if (match) {
    const bookId = match[1];
    if (!VALID_BOOK_IDS.has(bookId)) {
      return jsonResponse(404, { error: "Unknown book ID." });
    }

    if (method === "GET") {
      const ratings = await readRatings();
      return jsonResponse(200, { bookId, rating: ratings[bookId] ?? null });
    }

    if (method === "PUT" || method === "PATCH") {
      const { session, errorResponse } = requireAdmin(req);
      if (errorResponse) return errorResponse;

      let body;
      try {
        body = await req.json();
      } catch {
        return jsonResponse(400, { error: "Invalid JSON payload." });
      }

      const rating = parseRating(body.rating);
      if (rating === null) {
        return jsonResponse(400, { error: "Rating must be a number between 1.0 and 5.0." });
      }

      const ratings = await readRatings();
      ratings[bookId] = rating;
      await writeRatings(ratings);

      return jsonResponse(200, {
        bookId,
        rating: rating.toFixed(1),
        ratings,
        updatedBy: session.username,
      });
    }

    if (method === "DELETE") {
      const { session, errorResponse } = requireAdmin(req);
      if (errorResponse) return errorResponse;

      const ratings = await readRatings();
      delete ratings[bookId];
      await writeRatings(ratings);

      return jsonResponse(200, {
        bookId,
        deleted: true,
        ratings,
        updatedBy: session.username,
      });
    }
  }

  return jsonResponse(404, { error: "API endpoint not found." });
};

export const config = {
  path: "/api/*",
};
