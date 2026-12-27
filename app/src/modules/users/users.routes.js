import { Router } from "express";
import { verifyToken } from "../../middleware/auth.js";
import {
  getProfile,
  getRole,
  updateProfile,
} from "./users.controller.js";

const router = Router();

router.use(verifyToken);
router.get("/me", getProfile);
router.get("/profile", getProfile);
router.patch("/me", updateProfile);
router.patch("/profile", updateProfile);
router.get("/me/role", getRole);
router.get("/role", getRole);

export default router;
