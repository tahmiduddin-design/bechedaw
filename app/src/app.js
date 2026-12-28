
import "dotenv/config";
import cors from "cors";
import express from "express";
import { toNodeHandler } from "better-auth/node";

import { auth } from "./config/auth.js";
import { getDb } from "./config/db.js";

import categoriesRouter from "./modules/categories/categories.routes.js";
import listingsRouter from "./modules/listings/listings.routes.js";
import paymentsRouter from "./modules/payments/payments.routes.js";
import sellerApplicationsRouter from "./modules/sellerApplications/sellerApplications.routes.js";
import usersRouter from "./modules/users/users.routes.js";

const app = express();

// Allowed Frontend Origins
const allowedOrigins = [
  "https://bechedaw-v69h.vercel.app",
  "https://bechedaw-v69h-rchml11xt-hello-game.vercel.app",
  "https://bechedaw-v69.vercel.app",
  "https://bechedaw-two.vercel.app",
  "http://localhost:3000",
  process.env.CLIENT_URL?.trim().replace(/\/+$/, ""),
].filter(Boolean);

const corsOptions = {
  origin(origin, callback) {
    // Allow requests without an Origin header
    if (!origin) {
      return callback(null, true);
    }

    const normalizedOrigin = origin.trim().replace(/\/+$/, "");

    if (allowedOrigins.includes(normalizedOrigin)) {
      return callback(null, true);
    }

    console.log("Blocked by CORS:", origin);
    return callback(new Error("Not allowed by CORS"));
  },

  credentials: true,

  methods: [
    "GET",
    "POST",
    "PUT",
    "PATCH",
    "DELETE",
    "OPTIONS",
  ],

  allowedHeaders: [
    "Content-Type",
    "Authorization",
    "Cookie",
  ],

  optionsSuccessStatus: 204,
};

// CORS Middleware
app.use(cors(corsOptions));
app.options(/.*/, cors(corsOptions));

// Better Auth Route
app.all("/api/auth/*splat", toNodeHandler(auth));

// JSON Middleware
app.use(express.json());

// Health Check
app.get("/health", async (req, res) => {
  try {
    await (await getDb()).command({ ping: 1 });

    return res.json({
      status: "ok",
      db: "connected",
    });
  } catch (err) {
    console.error("Health check failed:", err);

    return res.status(503).json({
      status: "error",
      db: "disconnected",
    });
  }
});

// Database Middleware
app.use(async (req, res, next) => {
  try {
    req.db = await getDb();
    next();
  } catch (err) {
    next(err);
  }
});

// API Routes
app.use("/api/users", usersRouter);
app.use("/api/categories", categoriesRouter);
app.use("/api/listings", listingsRouter);
app.use("/api/seller-applications", sellerApplicationsRouter);
app.use("/api/payments", paymentsRouter);
app.use("/payments", paymentsRouter);

// 404 Handler
app.use((req, res) => {
  res.status(404).json({
    message: "Not found",
  });
});

// Global Error Handler
app.use((err, req, res, next) => {
  console.error("Server Error:", err);

  res.status(err.status || 500).json({
    message: err.message || "Internal server error",
  });
});

export default app;
