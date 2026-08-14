import mongoose from "mongoose";

const listingSchema = new mongoose.Schema(
  {
    restaurant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    foodType: {
      type: String,
      required: [true, "Food type is required"],
      trim: true,
    },
    quantity: {
      type: Number, // number of meals/servings
      required: [true, "Quantity is required"],
    },
    description: {
      type: String,
      trim: true,
    },
    image: {
      type: String, // stored file path/URL from Multer
      required: [true, "Image is required"],
    },

    // Inputs for shelf-life model (Module 2)
    packaging: {
      type: String,
      enum: ["Sealed", "Open Container", "Wrapped", "None"],
      default: "None",
    },
    storageTime: {
      type: Number, // hours since prepared
      default: 0,
    },
    temperature: {
      type: Number, // Celsius
    },
    humidity: {
      type: Number, // percentage
    },

    // Output from /predict-freshness (CNN) - matches API contract exactly
    prediction: {
      label: {
        type: String,
        enum: ["Fresh", "Moderately Fresh", "Spoiled", null],
        default: null,
      },
      confidence: { type: Number, default: null },
      scores: {
        Fresh: { type: Number },
        "Moderately Fresh": { type: Number },
        Spoiled: { type: Number },
      },
    },

    // Output from /predict-shelf-life
    shelfLife: {
      status: {
        type: String, // e.g. "Safe for 6 hours", "Expired"
        default: null,
      },
      hoursRemaining: {
        type: Number,
        default: null,
      },
    },

    // Output from /predict-priority (Random Forest)
    priorityScore: {
      type: Number, // 0-100
      default: null,
    },

    location: {
      lat: { type: Number },
      lng: { type: Number },
    },

    status: {
      type: String,
      enum: [
        "Pending Prediction", // just created, waiting on ML APIs
        "Available", // predictions done, visible to NGOs
        "Requested", // an NGO has requested pickup
        "Accepted", // a volunteer accepted
        "Completed", // picked up and delivered
        "Expired", // shelf-life ran out before pickup
      ],
      default: "Pending Prediction",
    },
  },
  { timestamps: true }
);

// Speeds up NGO/Volunteer dashboard queries that sort by urgency
listingSchema.index({ priorityScore: -1 });
listingSchema.index({ status: 1 });

const Listing = mongoose.model("Listing", listingSchema);
export default Listing;
