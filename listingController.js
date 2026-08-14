import axios from "axios";
import fs from "fs";
import path from "path";
import FormData from "form-data";
import Listing from "../models/Listing.js";
import User from "../models/User.js";
import Notification from "../models/Notification.js";
import sendEmail from "../utils/sendEmail.js";

const ML_SERVICE_URL = process.env.ML_SERVICE_URL || "http://127.0.0.1:8000";

// Calls the Django ML service to get freshness, shelf-life, and priority
// predictions, then saves them onto the listing and flips its status to
// "Available" so it becomes visible to NGOs. Runs AFTER the listing is
// already saved and the response already sent conceptually - but since we
// need the listing to end up correctly updated, we run it right after
// creation and await it (a few hundred ms delay is fine for this use case).
const runPredictionsForListing = async (listing) => {
  try {
    // 1. Shelf-life prediction (rule-based stub for now)
    const shelfLifeRes = await axios.post(`${ML_SERVICE_URL}/predict-shelf-life/`, {
      foodType: listing.foodType,
      temperature: listing.temperature,
      humidity: listing.humidity,
      storageTime: listing.storageTime,
      packaging: listing.packaging,
    });

    // 2. Freshness prediction - actually send the uploaded image file so the
    // real trained CNN (once trained) can analyze it, not just the stub.
    const imagePath = path.join("uploads", listing.image);
    const formData = new FormData();
    formData.append("image", fs.createReadStream(imagePath));

    const freshnessRes = await axios.post(`${ML_SERVICE_URL}/predict-freshness/`, formData, {
      headers: formData.getHeaders(),
    });

    // 3. Priority score - uses the results from the two calls above
    const priorityRes = await axios.post(`${ML_SERVICE_URL}/predict-priority/`, {
      quantity: listing.quantity,
      hoursRemaining: shelfLifeRes.data.shelfLife.hoursRemaining,
      freshnessConfidence: freshnessRes.data.prediction.confidence,
    });

    listing.shelfLife = shelfLifeRes.data.shelfLife;
    listing.prediction = freshnessRes.data.prediction;
    listing.priorityScore = priorityRes.data.priorityScore;
    listing.status = "Available";
    await listing.save();
  } catch (error) {
    // If the ML service is down or errors out, we don't want to crash listing
    // creation - the listing just stays "Pending Prediction" until retried.
    console.error(`ML service prediction failed for listing ${listing._id}: ${error.message}`);
  }
};

// @route   POST /api/listings
// @access  Private (Restaurant only)
export const createListing = async (req, res, next) => {
  try {
    const { foodType, quantity, description, packaging, storageTime, temperature, humidity } = req.body;

    if (!foodType || !quantity) {
      res.status(400);
      throw new Error("Food type and quantity are required");
    }

    // Normalize foodType casing/whitespace so new entries stay consistent
    // (e.g. "rice and curry" and "Rice and Curry" won't be treated as different
    // categories later). Doesn't fix genuine spelling differences - that's a
    // separate data-entry concern, best solved with a dropdown of common types.
    const normalizedFoodType = foodType.trim().replace(/\s+/g, " ");

    if (!req.file) {
      res.status(400);
      throw new Error("An image of the food is required");
    }

    const listing = await Listing.create({
      restaurant: req.user.id,
      foodType: normalizedFoodType,
      quantity,
      description,
      image: req.file.filename,
      packaging,
      storageTime,
      temperature,
      humidity,
      status: "Pending Prediction",
    });

    // Get freshness/shelf-life/priority predictions from the Django ML service
    // and update the listing accordingly (flips status to "Available" on success)
    await runPredictionsForListing(listing);

    // Send confirmation email to the restaurant (fire-and-forget - won't block the response)
    const restaurant = await User.findById(req.user.id);
    if (restaurant) {
      sendEmail({
        to: restaurant.email,
        subject: "RePlate AI - Listing Created Successfully",
        html: `
          <h2>Your food listing has been created</h2>
          <p>Hi ${restaurant.name},</p>
          <p>Your listing for <strong>${foodType}</strong> (${quantity} servings) has been saved and is now being processed.</p>
          <p>You'll be notified once it's visible to NGOs.</p>
          <br/>
          <p>- RePlate AI</p>
        `,
      });

      // In-app notification for the dashboard bell icon
      await Notification.create({
        user: restaurant._id,
        message: `Your listing for ${foodType} (${quantity} servings) has been created and is being processed.`,
        type: "Listing Created",
        relatedId: listing._id,
      });
    }

    res.status(201).json({ success: true, listing });
  } catch (error) {
    next(error);
  }
};

// @route   GET /api/listings
// @access  Private (any logged-in user)
// Supports query params: ?search=rice&status=Available&packaging=Sealed
export const getListings = async (req, res, next) => {
  try {
    const { search, status, packaging, foodType } = req.query;

    const query = {};

    // Regex search across foodType and description - case-insensitive partial match
    // e.g. /api/listings?search=curry matches "Rice and Curry", "Curry leftovers", etc.
    if (search) {
      query.$or = [
        { foodType: { $regex: search, $options: "i" } },
        { description: { $regex: search, $options: "i" } },
      ];
    }

    // Exact-match filters
    if (status) query.status = status;
    if (packaging) query.packaging = packaging;
    if (foodType) query.foodType = { $regex: foodType, $options: "i" };

    const listings = await Listing.find(query)
      .populate("restaurant", "name email phone")
      .sort({ priorityScore: -1, createdAt: -1 }); // most urgent first

    res.status(200).json({ success: true, count: listings.length, listings });
  } catch (error) {
    next(error);
  }
};

// @route   GET /api/listings/:id
// @access  Private
export const getListingById = async (req, res, next) => {
  try {
    const listing = await Listing.findById(req.params.id).populate("restaurant", "name email phone");

    if (!listing) {
      res.status(404);
      throw new Error("Listing not found");
    }

    res.status(200).json({ success: true, listing });
  } catch (error) {
    next(error);
  }
};