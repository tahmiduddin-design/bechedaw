import "dotenv/config";
import cors from "cors";
import express from "express";
import categoriesRouter from "./modules/categories/categories.routes.js";
import listingsRouter from "./modules/listings/listings.routes.js";
import paymentsRouter from "./modules/payments/payments.routes.js";
import sellerApplicationsRouter from "./modules/sellerApplications/sellerApplications.routes.js";
import usersRouter from "./modules/users/users.routes.js";
import { getDb } from "./config/db.js";

const app = express();

const allowedOrigins = [
  process.env.CLIENT_URL?.replace(/\/+$/, ""),
  "http://localhost:3000",
].filter(Boolean);

const corsOptions = {
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    return callback(new Error("Not allowed by CORS"));
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
};

app.use(cors(corsOptions));
app.use(express.json());

app.get("/health", async (req, res) => {
  try {
    await (await getDb()).command({ ping: 1 });
    res.json({ status: "ok", db: "connected" });
  } catch (err) {
    console.error("Health check database ping failed:", err.message);
    res.status(503).json({ status: "error", db: "disconnected" });
  }
});

app.use(async (req, res, next) => {
  try {
    req.db = await getDb();
    next();
  } catch (err) {
    next(err);
  }
});

app.use("/api/users", usersRouter);
app.use("/api/categories", categoriesRouter);
app.use("/api/listings", listingsRouter);
app.use("/api/seller-applications", sellerApplicationsRouter);
app.use("/api/payments", paymentsRouter);
app.use("/payments", paymentsRouter);

app.use((req, res) => {
  res.status(404).json({ message: "Not found" });
});

app.use((err, req, res, next) => {
  console.error(err);
  const status = err.status || 500;
  res
    .status(status)
    .json({ message: err.message || "Internal server error" });
});

export default app;
