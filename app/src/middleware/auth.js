
import { createRemoteJWKSet, jwtVerify } from "jose";
import { ObjectId } from "mongodb";
import { getDb } from "../config/db.js";

let jwks = null;
let jwksUrlCached = null;

function getJWKS() {
  const raw = (process.env.AUTH_JWKS_URL || "")
    .trim()
    .replace(/\/+$/, "");

  if (!raw) {
    throw new Error("Missing AUTH_JWKS_URL");
  }

  const parsed = new URL(raw);

  if (
    parsed.protocol !== "https:" &&
    parsed.protocol !== "http:"
  ) {
    throw new Error(
      "AUTH_JWKS_URL must start with http:// or https://"
    );
  }

  if (!jwks || jwksUrlCached !== parsed.toString()) {
    jwks = createRemoteJWKSet(parsed);
    jwksUrlCached = parsed.toString();
  }

  return jwks;
}

async function findUserById(db, id) {
  if (!id) return null;

  const idString = String(id);

  // First try String ID
  let user = await db.collection("users").findOne({
    _id: idString,
  });

  if (user) return user;

  // Then try MongoDB ObjectId
  if (ObjectId.isValid(idString)) {
    user = await db.collection("users").findOne({
      _id: new ObjectId(idString),
    });
  }

  return user;
}

function sellerStatusFor(user, role) {
  return (
    user.sellerStatus ??
    (role === "seller" || role === "vendor"
      ? "approved"
      : "none")
  );
}

export async function verifyToken(req, res, next) {
  try {
    const authHeader = req.get("Authorization") || "";
    const [scheme, token] = authHeader.trim().split(/\s+/);

    if (scheme !== "Bearer" || !token) {
      return res.status(401).json({
        message: "Missing Bearer token",
      });
    }

    const { payload } = await jwtVerify(token, getJWKS());

    const userId = payload.sub || payload.userId || payload.id;

    if (!userId) {
      return res.status(401).json({
        message: "Token has no subject",
      });
    }

    const db = req.db || (await getDb());

    const user = await findUserById(db, userId);

    if (!user) {
      return res.status(401).json({
        message: "User not found",
      });
    }

    if (user.isBlocked) {
      return res.status(403).json({
        message: "User is blocked",
      });
    }

    const role = user.role ?? "customer";

    req.auth = payload;
    req.dbUser = user;

    req.user = {
      id: String(user._id),
      email: user.email ?? "",
      name: user.name ?? "",
      image: user.image ?? null,
      phone: user.phone ?? null,
      role,
      isBlocked: Boolean(user.isBlocked),
      sellerStatus: sellerStatusFor(user, role),
    };

    return next();
  } catch (err) {
    console.error("JWT Verification Error:", err);

    return res.status(401).json({
      message: "Invalid or expired token",
      reason: err?.message || "Verification failed",
    });
  }
}

export function requireRole(...roles) {
  const allowed = new Set(roles);

  if (allowed.has("seller")) allowed.add("vendor");
  if (allowed.has("vendor")) allowed.add("seller");

  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        message: "Authentication required",
      });
    }

    if (!allowed.has(req.user.role)) {
      return res.status(403).json({
        message: "Forbidden: insufficient role",
      });
    }

    return next();
  };
}

export function requireAdmin(req, res, next) {
  return requireRole("admin")(req, res, next);
}

export function requireApprovedSeller(req, res, next) {
  if (!req.user) {
    return res.status(401).json({
      message: "Authentication required",
    });
  }

  if (
    req.user.role === "admin" ||
    req.user.role === "seller" ||
    req.user.role === "vendor" ||
    req.user.sellerStatus === "approved"
  ) {
    return next();
  }

  return res.status(403).json({
    message: "Forbidden: approved seller access required",
  });
}
