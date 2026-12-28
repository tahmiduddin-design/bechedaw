
import {
  createRemoteJWKSet,
  jwtVerify,
  decodeProtectedHeader,
} from "jose";

import { ObjectId } from "mongodb";
import { getDb } from "../config/db.js";

let jwks = null;
let jwksUrlCached = null;

function getJWKS() {
  const raw = (process.env.AUTH_JWKS_URL || "").trim();

  if (!raw) {
    throw new Error("AUTH_JWKS_URL is missing");
  }

  const parsed = new URL(raw);

  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    throw new Error("Invalid AUTH_JWKS_URL");
  }

  const normalizedUrl = parsed.toString();

  if (!jwks || jwksUrlCached !== normalizedUrl) {
    jwks = createRemoteJWKSet(parsed, {
      timeoutDuration: 10000,

      // Refresh JWKS when the requested kid is not found
      cooldownDuration: 0,

      // Cache JWKS for 10 minutes
      cacheMaxAge: 600000,
    });

    jwksUrlCached = normalizedUrl;
  }

  return jwks;
}

async function findUserById(db, id) {
  if (!id) return null;

  const idString = String(id);

  let user = await db.collection("users").findOne({
    _id: idString,
  });

  if (user) return user;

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

    const match = authHeader.match(/^Bearer\s+(.+)$/i);

    if (!match) {
      return res.status(401).json({
        message: "Missing Bearer token",
      });
    }

    const token = match[1].trim();

    if (!token) {
      return res.status(401).json({
        message: "Empty token",
      });
    }

    const header = decodeProtectedHeader(token);

    console.log("JWT Debug:", {
      tokenKid: header.kid,
      algorithm: header.alg,
      jwksUrl: process.env.AUTH_JWKS_URL,
    });

    if (header.alg !== "EdDSA") {
      return res.status(401).json({
        message: "Unsupported JWT algorithm",
      });
    }

    const { payload } = await jwtVerify(token, getJWKS(), {
      algorithms: ["EdDSA"],
    });

    const userId = payload.sub || payload.userId || payload.id;

    if (!userId) {
      return res.status(401).json({
        message: "Token has no subject",
      });
    }

    const db = req.db || await getDb();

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
    console.error("JWT Verification Error:", {
      code: err?.code,
      message: err?.message,
    });

    return res.status(401).json({
      message: "Invalid or expired token",
      reason: err?.code || err?.message || "Verification failed",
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
