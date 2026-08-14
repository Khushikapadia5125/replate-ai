import express from "express";
import { getAllUsers, toggleUserStatus } from "../controllers/adminController.js";
import { protect } from "../middleware/authMiddleware.js";
import { authorizeRoles } from "../middleware/roleMiddleware.js";

const router = express.Router();

router.get("/users", protect, authorizeRoles("Admin"), getAllUsers);
router.put("/users/:id/toggle-status", protect, authorizeRoles("Admin"), toggleUserStatus);

export default router;