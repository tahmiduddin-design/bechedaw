import { Router } from "express";
import { requireAdmin, verifyToken } from "../../middleware/auth.js";
import {
  applyAsSeller,
  approveApplication,
  getMyApplication,
  listApplications,
  rejectApplication,
} from "./sellerApplications.controller.js";

const router = Router();

router.post("/", verifyToken, applyAsSeller);
router.get("/mine", verifyToken, getMyApplication);
router.get("/", verifyToken, requireAdmin, listApplications);
router.patch("/:id/approve", verifyToken, requireAdmin, approveApplication);
router.post("/:id/approve", verifyToken, requireAdmin, approveApplication);
router.patch("/:id/reject", verifyToken, requireAdmin, rejectApplication);
router.post("/:id/reject", verifyToken, requireAdmin, rejectApplication);

export default router;
