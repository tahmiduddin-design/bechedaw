import { Router } from "express";
import { requireAdmin, verifyToken } from "../../middleware/auth.js";
import {
  createCategory,
  deleteCategory,
  getCategory,
  listCategories,
  updateCategory,
} from "./categories.controller.js";

const router = Router();

router.get("/", listCategories);
router.get("/:id", getCategory);
router.post("/", verifyToken, requireAdmin, createCategory);
router.patch("/:id", verifyToken, requireAdmin, updateCategory);
router.put("/:id", verifyToken, requireAdmin, updateCategory);
router.delete("/:id", verifyToken, requireAdmin, deleteCategory);

export default router;
