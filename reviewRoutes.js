import express from "express";
import { createReview, getReviewsForUser } from "../controllers/reviewController.js";
import { protect } from "../middleware/authMiddleware.js";
import { authorizeRoles } from "../middleware/roleMiddleware.js";

const router = express.Router();

// POST /api/reviews -> Restaurant or NGO leaves a review after a completed pickup
router.post("/", protect, authorizeRoles("Restaurant", "NGO"), createReview);

// GET /api/reviews/user/:userId -> anyone can view a user's reviews (e.g. restaurant profile page)
router.get("/user/:userId", protect, getReviewsForUser);

export default router;