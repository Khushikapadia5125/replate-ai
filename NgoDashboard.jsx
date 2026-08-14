import { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext.jsx";
import { getListings } from "../api/listings.js";
import { requestPickup, getPickups } from "../api/pickups.js";
import { createReview } from "../api/reviews.js";
import { SERVER_URL } from "../api/axios.js";
import DashboardHeader from "../components/DashboardHeader.jsx";
import "../styles/dashboard.css";

const statusToClass = (status) => {
  return "status-badge--" + status.toLowerCase().split(" ")[0];
};

const NgoDashboard = () => {
  const { user } = useAuth();

  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("Available");
  const [requestingId, setRequestingId] = useState(null);
  const [message, setMessage] = useState(null); // { type: "success" | "error", text }

  const [myPickups, setMyPickups] = useState([]);
  const [loadingPickups, setLoadingPickups] = useState(true);
  const [reviewFormId, setReviewFormId] = useState(null); // which pickup's review form is open
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewedIds, setReviewedIds] = useState(new Set()); // pickups already reviewed this session

  const loadListings = async () => {
    setLoading(true);
    try {
      const params = {};
      if (search) params.search = search;
      if (statusFilter) params.status = statusFilter;

      const { data } = await getListings(params);
      setListings(data.listings);
    } catch (err) {
      console.error("Failed to load listings", err);
    } finally {
      setLoading(false);
    }
  };

  // Debounced fetch - waits 400ms after the user stops typing before searching,
  // so we're not hitting the API on every keystroke.
  useEffect(() => {
    const timeout = setTimeout(() => {
      loadListings();
    }, 400);
    return () => clearTimeout(timeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, statusFilter]);

  const handleRequestPickup = async (listingId) => {
    setMessage(null);
    setRequestingId(listingId);
    try {
      await requestPickup(listingId);
      setMessage({ type: "success", text: "Pickup requested! You'll be notified once a volunteer accepts." });
      await loadListings(); // refresh so this listing's status updates
    } catch (err) {
      setMessage({ type: "error", text: err.response?.data?.error || "Failed to request pickup." });
    } finally {
      setRequestingId(null);
    }
  };

  const loadMyPickups = async () => {
    setLoadingPickups(true);
    try {
      const { data } = await getPickups(); // backend already scopes this to the logged-in NGO's own requests
      setMyPickups(data.pickupRequests);
    } catch (err) {
      console.error("Failed to load pickup requests", err);
    } finally {
      setLoadingPickups(false);
    }
  };

  useEffect(() => {
    loadMyPickups();
  }, []);

  const openReviewForm = (pickupId) => {
    setReviewFormId(pickupId);
    setReviewRating(5);
    setReviewComment("");
  };

  const handleSubmitReview = async (pickup) => {
    setSubmittingReview(true);
    try {
      await createReview({
        pickupRequestId: pickup._id,
        revieweeId: pickup.listing?.restaurant, // the restaurant that provided the food
        rating: reviewRating,
        comment: reviewComment,
      });
      setReviewedIds((prev) => new Set(prev).add(pickup._id));
      setReviewFormId(null);
      setMessage({ type: "success", text: "Thanks for your review!" });
    } catch (err) {
      setMessage({ type: "error", text: err.response?.data?.error || "Failed to submit review." });
      // If it already existed, treat it as reviewed so the form doesn't stay stuck open
      if (err.response?.data?.error?.includes("already reviewed")) {
        setReviewedIds((prev) => new Set(prev).add(pickup._id));
        setReviewFormId(null);
      }
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <div className="dash-page">
      <DashboardHeader title="NGO Dashboard" />

      <div className="dash-content">
        <div className="dash-toolbar">
          <h2>Available Food</h2>
        </div>

        {message && (
          <div className={message.type === "success" ? "toast-success" : "form-error"}>{message.text}</div>
        )}

        <div className="search-bar">
          <input
            type="text"
            placeholder="Search by food type or description..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="Available">Available</option>
            <option value="Requested">Requested</option>
            <option value="Accepted">Accepted</option>
            <option value="Completed">Completed</option>
            <option value="">All statuses</option>
          </select>
        </div>

        {loading ? (
          <p>Loading listings...</p>
        ) : listings.length === 0 ? (
          <div className="empty-state">
            <p>No listings match your search right now. Try a different filter.</p>
          </div>
        ) : (
          <div className="listing-grid">
            {listings.map((listing) => (
              <div className="listing-card" key={listing._id}>
                <img
                  className="listing-card__image"
                  src={`${SERVER_URL}/uploads/${listing.image}`}
                  alt={listing.foodType}
                  onError={(e) => {
                    e.target.style.display = "none";
                  }}
                />
                <div className="listing-card__body">
                  <p className="listing-card__title">{listing.foodType}</p>
                  <p className="listing-card__meta">
                    {listing.quantity} servings · {listing.restaurant?.name || "Unknown restaurant"}
                  </p>
                  <span className={`status-badge ${statusToClass(listing.status)}`}>{listing.status}</span>
                </div>
                {listing.status === "Available" && (
                  <div className="listing-card__footer">
                    <button
                      className="btn-request"
                      disabled={requestingId === listing._id}
                      onClick={() => handleRequestPickup(listing._id)}
                    >
                      {requestingId === listing._id ? "Requesting..." : "Request Pickup"}
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        <div className="dash-toolbar" style={{ marginTop: "2.5rem" }}>
          <h2>My Pickup Requests</h2>
        </div>

        {loadingPickups ? (
          <p>Loading your pickup requests...</p>
        ) : myPickups.length === 0 ? (
          <div className="empty-state">
            <p>You haven't requested any pickups yet.</p>
          </div>
        ) : (
          <div className="listing-grid">
            {myPickups.map((pickup) => {
              const alreadyReviewed = reviewedIds.has(pickup._id);
              const canReview = pickup.status === "Completed" && !alreadyReviewed;

              return (
                <div className="listing-card" key={pickup._id}>
                  <div className="listing-card__body">
                    <p className="listing-card__title">{pickup.listing?.foodType || "Listing unavailable"}</p>
                    <p className="listing-card__meta">Volunteer: {pickup.volunteer?.name || "Not yet assigned"}</p>
                    <span className={`status-badge ${statusToClass(pickup.status)}`}>{pickup.status}</span>
                  </div>

                  {canReview && reviewFormId !== pickup._id && (
                    <div className="listing-card__footer">
                      <button className="btn-request" onClick={() => openReviewForm(pickup._id)}>
                        Leave a Review
                      </button>
                    </div>
                  )}

                  {canReview && reviewFormId === pickup._id && (
                    <div className="listing-card__footer">
                      <div className="form-field">
                        <label>Rating</label>
                        <select value={reviewRating} onChange={(e) => setReviewRating(Number(e.target.value))}>
                          <option value={5}>5 - Excellent</option>
                          <option value={4}>4 - Good</option>
                          <option value={3}>3 - Okay</option>
                          <option value={2}>2 - Poor</option>
                          <option value={1}>1 - Very Poor</option>
                        </select>
                      </div>
                      <div className="form-field">
                        <label>Comment (optional)</label>
                        <input
                          value={reviewComment}
                          onChange={(e) => setReviewComment(e.target.value)}
                          placeholder="How was the food quality and packaging?"
                        />
                      </div>
                      <button
                        className="btn-request"
                        disabled={submittingReview}
                        onClick={() => handleSubmitReview(pickup)}
                      >
                        {submittingReview ? "Submitting..." : "Submit Review"}
                      </button>
                    </div>
                  )}

                  {alreadyReviewed && (
                    <div className="listing-card__footer">
                      <p className="listing-card__meta">✓ You reviewed this pickup</p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default NgoDashboard;