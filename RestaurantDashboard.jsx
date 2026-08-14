import { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext.jsx";
import { createListing, getListings } from "../api/listings.js";
import { SERVER_URL } from "../api/axios.js";
import DashboardHeader from "../components/DashboardHeader.jsx";
import "../styles/dashboard.css";

const emptyForm = {
  foodType: "",
  quantity: "",
  description: "",
  packaging: "Sealed",
  storageTime: "",
  temperature: "",
  humidity: "",
};

// Converts "Pending Prediction" -> "pending", "Available" -> "available", etc.
// so it maps cleanly onto the CSS classes in dashboard.css
const statusToClass = (status) => {
  return "status-badge--" + status.toLowerCase().split(" ")[0];
};

const RestaurantDashboard = () => {
  const { user } = useAuth();

  const [listings, setListings] = useState([]);
  const [loadingListings, setLoadingListings] = useState(true);

  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState(emptyForm);
  const [imageFile, setImageFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const loadListings = async () => {
    setLoadingListings(true);
    try {
      const { data } = await getListings();
      // The API returns all listings platform-wide; we only want this restaurant's own.
      const own = data.listings.filter((listing) => listing.restaurant?._id === user.id);
      setListings(own);
    } catch (err) {
      console.error("Failed to load listings", err);
    } finally {
      setLoadingListings(false);
    }
  };

  useEffect(() => {
    loadListings();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleFileChange = (e) => {
    setImageFile(e.target.files[0]);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!imageFile) {
      setError("Please select an image of the food.");
      return;
    }

    setSubmitting(true);
    try {
      const payload = new FormData();
      Object.entries(formData).forEach(([key, value]) => payload.append(key, value));
      payload.append("image", imageFile);

      await createListing(payload);

      setFormData(emptyForm);
      setImageFile(null);
      setShowForm(false);
      await loadListings();
    } catch (err) {
      setError(err.response?.data?.error || "Failed to create listing. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="dash-page">
      <DashboardHeader title="Restaurant Dashboard" />

      <div className="dash-content">
        <div className="dash-toolbar">
          <h2>Your Listings</h2>
          <button className="btn-primary" onClick={() => setShowForm((prev) => !prev)}>
            {showForm ? "Cancel" : "+ Create Listing"}
          </button>
        </div>

        {showForm && (
          <div className="create-listing-card">
            <h3>New Food Listing</h3>
            <form onSubmit={handleSubmit}>
              {error && <div className="form-error">{error}</div>}

              <div className="form-grid">
                <div className="form-field">
                  <label htmlFor="foodType">Food type</label>
                  <input
                    id="foodType"
                    name="foodType"
                    value={formData.foodType}
                    onChange={handleChange}
                    placeholder="e.g. Rice and Curry"
                    required
                  />
                </div>

                <div className="form-field">
                  <label htmlFor="quantity">Quantity (servings)</label>
                  <input
                    id="quantity"
                    name="quantity"
                    type="number"
                    min="1"
                    value={formData.quantity}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="form-field form-field--full">
                  <label htmlFor="description">Description</label>
                  <input
                    id="description"
                    name="description"
                    value={formData.description}
                    onChange={handleChange}
                    placeholder="Optional details about the food"
                  />
                </div>

                <div className="form-field">
                  <label htmlFor="packaging">Packaging</label>
                  <select id="packaging" name="packaging" value={formData.packaging} onChange={handleChange}>
                    <option value="Sealed">Sealed</option>
                    <option value="Open Container">Open Container</option>
                    <option value="Wrapped">Wrapped</option>
                    <option value="None">None</option>
                  </select>
                </div>

                <div className="form-field">
                  <label htmlFor="storageTime">Hours since prepared</label>
                  <input
                    id="storageTime"
                    name="storageTime"
                    type="number"
                    min="0"
                    value={formData.storageTime}
                    onChange={handleChange}
                  />
                </div>

                <div className="form-field">
                  <label htmlFor="temperature">Storage temperature (°C)</label>
                  <input
                    id="temperature"
                    name="temperature"
                    type="number"
                    value={formData.temperature}
                    onChange={handleChange}
                  />
                </div>

                <div className="form-field">
                  <label htmlFor="humidity">Humidity (%)</label>
                  <input
                    id="humidity"
                    name="humidity"
                    type="number"
                    value={formData.humidity}
                    onChange={handleChange}
                  />
                </div>

                <div className="form-field form-field--full">
                  <label htmlFor="image">Photo of the food</label>
                  <input id="image" type="file" accept=".jpg,.jpeg,.png" onChange={handleFileChange} required />
                </div>
              </div>

              <button type="submit" className="form-submit" disabled={submitting}>
                {submitting ? "Creating..." : "Create Listing"}
              </button>
            </form>
          </div>
        )}

        {loadingListings ? (
          <p>Loading your listings...</p>
        ) : listings.length === 0 ? (
          <div className="empty-state">
            <p>You haven't created any listings yet.</p>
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
                  <p className="listing-card__meta">{listing.quantity} servings</p>
                  <span className={`status-badge ${statusToClass(listing.status)}`}>{listing.status}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default RestaurantDashboard;