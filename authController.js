import jwt from "jsonwebtoken";
import User from "../models/User.js";

// Helper: generates a signed JWT containing the user's id and role
const generateToken = (userId, role) => {
  return jwt.sign({ id: userId, role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
  });
};

// @route   POST /api/auth/register
// @access  Public
export const registerUser = async (req, res, next) => {
  try {
    const { name, email, password, role, phone, address } = req.body;

    // Basic validation
    if (!name || !email || !password || !role) {
      res.status(400);
      throw new Error("Name, email, password, and role are all required");
    }

    const validRoles = ["Restaurant", "NGO", "Volunteer", "Admin"];
    if (!validRoles.includes(role)) {
      res.status(400);
      throw new Error(`Role must be one of: ${validRoles.join(", ")}`);
    }

    // Check if user already exists
    const userExists = await User.findOne({ email });
    if (userExists) {
      res.status(400);
      throw new Error("A user with this email already exists");
    }

    // Password gets hashed automatically by the pre-save hook in User model
    const user = await User.create({ name, email, password, role, phone, address });

    const token = generateToken(user._id, user.role);

    res.status(201).json({
      success: true,
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    next(error); // passes to centralized errorHandler middleware
  }
};

// @route   POST /api/auth/login
// @access  Public
export const loginUser = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      res.status(400);
      throw new Error("Email and password are required");
    }

    // .select("+password") needed since password has select:false in schema
    const user = await User.findOne({ email }).select("+password");

    if (!user || !(await user.matchPassword(password))) {
      res.status(401);
      throw new Error("Invalid email or password");
    }

    if (!user.isActive) {
      res.status(403);
      throw new Error("This account has been suspended. Contact admin.");
    }

    const token = generateToken(user._id, user.role);

    res.status(200).json({
      success: true,
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @route   GET /api/auth/me
// @access  Private (any logged-in user)
export const getMe = async (req, res, next) => {
  try {
    // req.user is attached by the protect middleware (built next)
    const user = await User.findById(req.user.id);
    res.status(200).json({ success: true, user });
  } catch (error) {
    next(error);
  }
};
