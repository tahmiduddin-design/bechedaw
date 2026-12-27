import { Router } from "express";
import { verifyToken } from "../../middleware/auth.js";
import {
  createCheckoutSession,
  verifyCheckout,
} from "./payments.controller.js";

const router = Router();

router.post("/checkout-session", verifyToken, createCheckoutSession);
router.post("/checkout-verify", verifyToken, verifyCheckout);

export default router;
