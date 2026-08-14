import PickupRequest from "../models/PickupRequest.js";
import Listing from "../models/Listing.js";
import User from "../models/User.js";
import Notification from "../models/Notification.js";
import sendEmail from "../utils/sendEmail.js";

// @route   POST /api/pickups
// @access  Private (NGO only)
// Body: { listingId }
export const createPickupRequest = async (req, res, next) => {
  try {
    const { listingId } = req.body;

    if (!listingId) {
      res.status(400);
      throw new Error("listingId is required");
    }

    const listing = await Listing.findById(listingId);
    if (!listing) {
      res.status(404);
      throw new Error("Listing not found");
    }

    if (listing.status !== "Available") {
      res.status(400);
      throw new Error(`This listing is not available for pickup (current status: ${listing.status})`);
    }

    const pickupRequest = await PickupRequest.create({
      listing: listingId,
      ngo: req.user.id,
      status: "Pending",
    });

    // Reflect on the listing itself so it stops showing as "Available" to other NGOs
    listing.status = "Requested";
    await listing.save();

    // Notify the restaurant that an NGO wants this listing
    const restaurant = await User.findById(listing.restaurant);
    const ngo = await User.findById(req.user.id);
    if (restaurant) {
      sendEmail({
        to: restaurant.email,
        subject: "RePlate AI - Pickup Requested",
        html: `
          <h2>An NGO wants to pick up your food</h2>
          <p>Hi ${restaurant.name},</p>
          <p><strong>${ngo?.name || "An NGO"}</strong> has requested a pickup for your <strong>${listing.foodType}</strong> listing.</p>
          <p>A volunteer will be assigned shortly.</p>
          <br/>
          <p>- RePlate AI</p>
        `,
      });

      await Notification.create({
        user: restaurant._id,
        message: `${ngo?.name || "An NGO"} requested a pickup for your ${listing.foodType} listing.`,
        type: "Pickup Requested",
        relatedId: pickupRequest._id,
      });
    }

    res.status(201).json({ success: true, pickupRequest });
  } catch (error) {
    next(error);
  }
};

// @route   GET /api/pickups
// @access  Private (Volunteer sees all pending; NGO sees their own; Admin sees all)
export const getPickupRequests = async (req, res, next) => {
  try {
    let query = {};

    // Volunteers need to see: pending requests (available to accept) AND
    // their own accepted-but-not-yet-completed requests (so they can mark them done)
    if (req.user.role === "Volunteer") {
      query.$or = [{ status: "Pending" }, { status: "Accepted", volunteer: req.user.id }];
    }

    // NGOs should only see their own requests
    if (req.user.role === "NGO") {
      query.ngo = req.user.id;
    }

    const pickupRequests = await PickupRequest.find(query)
      .populate({
        path: "listing",
        select: "foodType quantity image priorityScore status restaurant",
      })
      .populate("ngo", "name phone address")
      .populate("volunteer", "name phone")
      .sort({ createdAt: -1 });

    // Volunteers see most urgent listings first (uses priorityScore from the linked listing)
    if (req.user.role === "Volunteer") {
      pickupRequests.sort((a, b) => (b.listing?.priorityScore || 0) - (a.listing?.priorityScore || 0));
    }

    res.status(200).json({ success: true, count: pickupRequests.length, pickupRequests });
  } catch (error) {
    next(error);
  }
};

// @route   PUT /api/pickups/:id/accept
// @access  Private (Volunteer only)
export const acceptPickupRequest = async (req, res, next) => {
  try {
    const pickupRequest = await PickupRequest.findById(req.params.id);

    if (!pickupRequest) {
      res.status(404);
      throw new Error("Pickup request not found");
    }

    if (pickupRequest.status !== "Pending") {
      res.status(400);
      throw new Error(`This request has already been ${pickupRequest.status.toLowerCase()}`);
    }

    pickupRequest.volunteer = req.user.id;
    pickupRequest.status = "Accepted";
    pickupRequest.acceptedAt = new Date();
    await pickupRequest.save();

    // Keep the listing's status in sync
    await Listing.findByIdAndUpdate(pickupRequest.listing, { status: "Accepted" });

    // Notify the NGO that a volunteer has been assigned
    const ngo = await User.findById(pickupRequest.ngo);
    const volunteer = await User.findById(req.user.id);
    if (ngo) {
      sendEmail({
        to: ngo.email,
        subject: "RePlate AI - Volunteer Assigned",
        html: `
          <h2>A volunteer is on the way</h2>
          <p>Hi ${ngo.name},</p>
          <p><strong>${volunteer?.name || "A volunteer"}</strong> has accepted your pickup request and will collect the food soon.</p>
          <br/>
          <p>- RePlate AI</p>
        `,
      });

      await Notification.create({
        user: ngo._id,
        message: `${volunteer?.name || "A volunteer"} accepted your pickup request.`,
        type: "Pickup Accepted",
        relatedId: pickupRequest._id,
      });
    }

    res.status(200).json({ success: true, pickupRequest });
  } catch (error) {
    next(error);
  }
};

// @route   PUT /api/pickups/:id/complete
// @access  Private (Volunteer only)
export const completePickupRequest = async (req, res, next) => {
  try {
    const pickupRequest = await PickupRequest.findById(req.params.id);

    if (!pickupRequest) {
      res.status(404);
      throw new Error("Pickup request not found");
    }

    if (pickupRequest.volunteer?.toString() !== req.user.id) {
      res.status(403);
      throw new Error("You can only complete pickups assigned to you");
    }

    if (pickupRequest.status !== "Accepted") {
      res.status(400);
      throw new Error("This pickup must be accepted before it can be marked complete");
    }

    pickupRequest.status = "Completed";
    pickupRequest.completedAt = new Date();
    await pickupRequest.save();

    await Listing.findByIdAndUpdate(pickupRequest.listing, { status: "Completed" });

    // Notify both parties that the donation is done
    const listing = await Listing.findById(pickupRequest.listing);
    const restaurant = await User.findById(listing?.restaurant);
    const ngo = await User.findById(pickupRequest.ngo);

    const completionEmailHtml = `
      <h2>Donation Completed 🎉</h2>
      <p>The pickup for <strong>${listing?.foodType || "the listing"}</strong> has been marked as completed.</p>
      <p>Thank you for helping reduce food waste with RePlate AI.</p>
      <br/>
      <p>- RePlate AI</p>
    `;

    if (restaurant) {
      sendEmail({ to: restaurant.email, subject: "RePlate AI - Donation Completed", html: completionEmailHtml });
      await Notification.create({
        user: restaurant._id,
        message: `Your donation of ${listing?.foodType || "food"} has been completed. Thank you!`,
        type: "Pickup Completed",
        relatedId: pickupRequest._id,
      });
    }
    if (ngo) {
      sendEmail({ to: ngo.email, subject: "RePlate AI - Donation Completed", html: completionEmailHtml });
      await Notification.create({
        user: ngo._id,
        message: `Your pickup of ${listing?.foodType || "food"} has been marked completed.`,
        type: "Pickup Completed",
        relatedId: pickupRequest._id,
      });
    }

    res.status(200).json({ success: true, pickupRequest });
  } catch (error) {
    next(error);
  }
};