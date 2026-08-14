import express from "express";
import { createListing, getListings, getListingById } from "../controllers/listingController.js";
import { protect } from "../middleware/authMiddleware.js";
import { authorizeRoles } from "../middleware/roleMiddleware.js";
import upload from "../middleware/uploadMiddleware.js";

const router = express.Router();

// POST /api/listings -> only logged-in Restaurants can create a listing, with 1 image
router.post("/", protect, authorizeRoles("Restaurant"), upload.single("image"), createListing);

// GET /api/listings -> any logged-in user can view all listings
router.get("/", protect, getListings);

// GET /api/listings/:id -> any logged-in user can view one listing
router.get("/:id", protect, getListingById);

export default router;