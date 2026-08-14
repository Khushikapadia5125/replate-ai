import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: [true, "Password is required"],
      minlength: 6,
      select: false, // never return password by default in queries
    },
    role: {
      type: String,
      enum: ["Restaurant", "NGO", "Volunteer", "Admin"],
      required: [true, "Role is required"],
    },
    phone: {
      type: String,
      trim: true,
    },
    address: {
      type: String,
      trim: true,
    },
    // Used later for distance-based sorting/filtering on dashboards
    location: {
      lat: { type: Number },
      lng: { type: Number },
    },
    // Admin can suspend accounts
    isActive: {
      type: Boolean,
      default: true,
    },
    // Aggregated from Review model later (avoids recalculating every time)
    averageRating: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true } // adds createdAt, updatedAt automatically
);

// Hash password before saving, but only if it was modified
userSchema.pre("save", async function () {
  if (!this.isModified("password")) return;
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

// Instance method to check password on login
userSchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

const User = mongoose.model("User", userSchema);
export default User;
