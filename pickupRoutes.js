import express from "express";
import {
  createPickupRequest,
  getPickupRequests,
  acceptPickupRequest,
  completePickupRequest,
} from "../controllers/pickupController.js";
import { protect } from "../middleware/authMiddleware.js";
import { authorizeRoles } from "../middleware/roleMiddleware.js";

const router = express.Router();

// POST /api/pickups -> NGO requests a pickup for a listing
router.post("/", protect, authorizeRoles("NGO"), createPickupRequest);

// GET /api/pickups -> role-aware list (NGO sees own, Volunteer sees pending, Admin sees all)
router.get("/", protect, getPickupRequests);

// PUT /api/pickups/:id/accept -> Volunteer accepts a pending pickup
router.put("/:id/accept", protect, authorizeRoles("Volunteer"), acceptPickupRequest);

// PUT /api/pickups/:id/complete -> Volunteer marks their accepted pickup as done
router.put("/:id/complete", protect, authorizeRoles("Volunteer"), completePickupRequest);

export default router;