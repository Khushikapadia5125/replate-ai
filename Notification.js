import mongoose from "mongoose";

const notificationSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true, // who this notification is for
    },
    message: {
      type: String,
      required: true,
    },
    type: {
      type: String,
      enum: [
        "Listing Created",
        "Pickup Requested",
        "Pickup Accepted",
        "Pickup Completed",
        "Review Received",
        "General",
      ],
      default: "General",
    },
    // Optional link back to whatever this notification is about
    relatedListing: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Listing",
      default: null,
    },
    relatedPickupRequest: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "PickupRequest",
      default: null,
    },
    isRead: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

// Speeds up "get my unread notifications" queries on dashboards
notificationSchema.index({ user: 1, isRead: 1 });

const Notification = mongoose.model("Notification", notificationSchema);
export default Notification;