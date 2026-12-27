import { Router } from "express";
import {
  requireApprovedSeller,
  verifyToken,
} from "../../middleware/auth.js";
import {
  createListing,
  deleteListing,
  getListing,
  listListings,
  updateListing,
} from "./listings.controller.js";

const router = Router();

router.get("/", listListings);
router.get("/:id", getListing);
router.post("/", verifyToken, requireApprovedSeller, createListing);
router.patch("/:id", verifyToken, updateListing);
router.put("/:id", verifyToken, updateListing);
router.delete("/:id", verifyToken, deleteListing);

export default router;
