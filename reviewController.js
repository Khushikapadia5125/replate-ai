import Review from "../models/Review.js";
import PickupRequest from "../models/PickupRequest.js";
import User from "../models/User.js";

// @route   POST /api/reviews
// @access  Private (NGO or Restaurant, only on a Completed pickup they were part of)
// Body: { pickupRequestId, revieweeId, rating, comment }
export const createReview = async (req, res, next) => {
  try {
    const { pickupRequestId, revieweeId, rating, comment } = req.body;

    if (!pickupRequestId || !revieweeId || !rating) {
      res.status(400);
      throw new Error("pickupRequestId, revieweeId, and rating are required");
    }

    if (rating < 1 || rating > 5) {
      res.status(400);
      throw new Error("Rating must be between 1 and 5");
    }

    const pickupRequest = await PickupRequest.findById(pickupRequestId).populate("listing");

    if (!pickupRequest) {
      res.status(404);
      throw new Error("Pickup request not found");
    }

    if (pickupRequest.status !== "Completed") {
      res.status(400);
      throw new Error("You can only review a completed pickup");
    }

    // Confirm the reviewer was actually part of this pickup (NGO or the restaurant that owns the listing)
    const restaurantId = pickupRequest.listing.restaurant.toString();
    const ngoId = pickupRequest.ngo.toString();
    const reviewerId = req.user.id;

    const isReviewerInvolved = reviewerId === restaurantId || reviewerId === ngoId;
    if (!isReviewerInvolved) {
      res.status(403);
      throw new Error("You were not part of this pickup, so you cannot review it");
    }

    // Prevent reviewing yourself
    if (reviewerId === revieweeId) {
      res.status(400);
      throw new Error("You cannot review yourself");
    }

    const review = await Review.create({
      reviewer: reviewerId,
      reviewee: revieweeId,
      pickupRequest: pickupRequestId,
      rating,
      comment,
    });

    // Recalculate the reviewee's average rating
    const allReviews = await Review.find({ reviewee: revieweeId });
    const avgRating =
      allReviews.reduce((sum, r) => sum + r.rating, 0) / allReviews.length;

    await User.findByIdAndUpdate(revieweeId, {
      averageRating: Math.round(avgRating * 10) / 10, // rounds to 1 decimal
    });

    res.status(201).json({ success: true, review });
  } catch (error) {
    // Handles the duplicate-review case from the unique index in the Review model
    if (error.code === 11000) {
      res.status(400);
      return next(new Error("You have already reviewed this pickup"));
    }
    next(error);
  }
};

// @route   GET /api/reviews/user/:userId
// @access  Private (any logged-in user - e.g. to show on a restaurant's public profile)
export const getReviewsForUser = async (req, res, next) => {
  try {
    const reviews = await Review.find({ reviewee: req.params.userId })
      .populate("reviewer", "name role")
      .populate("pickupRequest", "completedAt")
      .sort({ createdAt: -1 });

    res.status(200).json({ success: true, count: reviews.length, reviews });
  } catch (error) {
    next(error);
  }
};