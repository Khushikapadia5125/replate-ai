import User from "../models/User.js";

// @route   GET /api/admin/users
// @access  Private (Admin only)
export const getAllUsers = async (req, res, next) => {
  try {
    const users = await User.find().sort({ createdAt: -1 });
    res.status(200).json({ success: true, count: users.length, users });
  } catch (error) {
    next(error);
  }
};

// @route   PUT /api/admin/users/:id/toggle-status
// @access  Private (Admin only)
// Flips a user's isActive flag - suspends them if active, reactivates if suspended.
export const toggleUserStatus = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);

    if (!user) {
      res.status(404);
      throw new Error("User not found");
    }

    // Prevent an admin from accidentally suspending their own account
    if (user._id.toString() === req.user.id) {
      res.status(400);
      throw new Error("You cannot suspend your own account");
    }

    user.isActive = !user.isActive;
    await user.save();

    res.status(200).json({ success: true, user });
  } catch (error) {
    next(error);
  }
};