import { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext.jsx";
import { getPickups, acceptPickup, completePickup } from "../api/pickups.js";
import { SERVER_URL } from "../api/axios.js";
import DashboardHeader from "../components/DashboardHeader.jsx";
import "../styles/dashboard.css";

const VolunteerDashboard = () => {
  const { user } = useAuth();

  const [pickups, setPickups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actingId, setActingId] = useState(null); // which pickup is currently being accepted/completed
  const [message, setMessage] = useState(null);

  const loadPickups = async () => {
    setLoading(true);
    try {
      const { data } = await getPickups();
      setPickups(data.pickupRequests);
    } catch (err) {
      console.error("Failed to load pickups", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPickups();
  }, []);

  const handleAccept = async (pickupId) => {
    setMessage(null);
    setActingId(pickupId);
    try {
      await acceptPickup(pickupId);
      setMessage({ type: "success", text: "Pickup accepted! It's now in your list to complete." });
      await loadPickups();
    } catch (err) {
      setMessage({ type: "error", text: err.response?.data?.error || "Failed to accept pickup." });
    } finally {
      setActingId(null);
    }
  };

  const handleComplete = async (pickupId) => {
    setMessage(null);
    setActingId(pickupId);
    try {
      await completePickup(pickupId);
      setMessage({ type: "success", text: "Pickup marked as completed. Thank you!" });
      await loadPickups();
    } catch (err) {
      setMessage({ type: "error", text: err.response?.data?.error || "Failed to complete pickup." });
    } finally {
      setActingId(null);
    }
  };

  const pendingPickups = pickups.filter((p) => p.status === "Pending");
  const myAcceptedPickups = pickups.filter((p) => p.status === "Accepted" && p.volunteer?._id === user.id);

  const renderPickupCard = (pickup, actionLabel, onAction) => (
    <div className="listing-card" key={pickup._id}>
      {pickup.listing?.image && (
        <img
          className="listing-card__image"
          src={`${SERVER_URL}/uploads/${pickup.listing.image}`}
          alt={pickup.listing?.foodType}
          onError={(e) => {
            e.target.style.display = "none";
          }}
        />
      )}
      <div className="listing-card__body">
        <p className="listing-card__title">{pickup.listing?.foodType || "Listing unavailable"}</p>
        <p className="listing-card__meta">
          {pickup.listing?.quantity} servings · Requested by {pickup.ngo?.name || "an NGO"}
        </p>
        {pickup.ngo?.address && <p className="listing-card__meta">Deliver to: {pickup.ngo.address}</p>}
      </div>
      <div className="listing-card__footer">
        <button className="btn-request" disabled={actingId === pickup._id} onClick={() => onAction(pickup._id)}>
          {actingId === pickup._id ? "Please wait..." : actionLabel}
        </button>
      </div>
    </div>
  );

  return (
    <div className="dash-page">
      <DashboardHeader title="Volunteer Dashboard" />

      <div className="dash-content">
        {message && (
          <div className={message.type === "success" ? "toast-success" : "form-error"}>{message.text}</div>
        )}

        {loading ? (
          <p>Loading pickups...</p>
        ) : (
          <>
            <div className="dash-toolbar">
              <h2>Your Accepted Pickups</h2>
            </div>
            {myAcceptedPickups.length === 0 ? (
              <div className="empty-state">
                <p>You don't have any pickups in progress right now.</p>
              </div>
            ) : (
              <div className="listing-grid" style={{ marginBottom: "2.5rem" }}>
                {myAcceptedPickups.map((pickup) => renderPickupCard(pickup, "Mark as Completed", handleComplete))}
              </div>
            )}

            <div className="dash-toolbar">
              <h2>Pending Pickups (Sorted by Urgency)</h2>
            </div>
            {pendingPickups.length === 0 ? (
              <div className="empty-state">
                <p>No pickups are waiting right now. Check back soon.</p>
              </div>
            ) : (
              <div className="listing-grid">
                {pendingPickups.map((pickup) => renderPickupCard(pickup, "Accept Pickup", handleAccept))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default VolunteerDashboard;