import { useState, useEffect } from "react";
import { getAllUsers, toggleUserStatus } from "../api/admin.js";
import { getListings } from "../api/listings.js";
import { getPickups } from "../api/pickups.js";
import { getAnalyticsDashboard } from "../api/analytics.js";
import DashboardHeader from "../components/DashboardHeader.jsx";
import "../styles/dashboard.css";

const statusToClass = (status) => "status-badge--" + status.toLowerCase().split(" ")[0];

const AdminDashboard = () => {
  const [activeTab, setActiveTab] = useState("users");

  const [users, setUsers] = useState([]);
  const [listings, setListings] = useState([]);
  const [pickups, setPickups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState(null);
  const [togglingId, setTogglingId] = useState(null);

  const [analytics, setAnalytics] = useState(null);
  const [loadingAnalytics, setLoadingAnalytics] = useState(false);
  const [analyticsError, setAnalyticsError] = useState(null);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [usersRes, listingsRes, pickupsRes] = await Promise.all([
        getAllUsers(),
        getListings(),
        getPickups(),
      ]);
      setUsers(usersRes.data.users);
      setListings(listingsRes.data.listings);
      setPickups(pickupsRes.data.pickupRequests);
    } catch (err) {
      console.error("Failed to load admin data", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleToggleStatus = async (userId) => {
    setMessage(null);
    setTogglingId(userId);
    try {
      await toggleUserStatus(userId);
      await loadAll();
    } catch (err) {
      setMessage({ type: "error", text: err.response?.data?.error || "Failed to update user status." });
    } finally {
      setTogglingId(null);
    }
  };

  const loadAnalytics = async () => {
    setLoadingAnalytics(true);
    setAnalyticsError(null);
    try {
      const { data } = await getAnalyticsDashboard();
      setAnalytics(data);
    } catch (err) {
      console.error("Failed to load analytics", err);
      setAnalyticsError("Could not reach the analytics service. Make sure the Django ML service is running on port 8000.");
    } finally {
      setLoadingAnalytics(false);
    }
  };

  const handleTabClick = (tab) => {
    setActiveTab(tab);
    if (tab === "analytics" && !analytics) {
      loadAnalytics();
    }
  };

  return (
    <div className="dash-page">
      <DashboardHeader title="Admin Dashboard" />

      <div className="dash-content">
        {message && <div className="form-error">{message.text}</div>}

        <div className="admin-tabs">
          <button
            className={`admin-tab ${activeTab === "users" ? "admin-tab--active" : ""}`}
            onClick={() => handleTabClick("users")}
          >
            Users ({users.length})
          </button>
          <button
            className={`admin-tab ${activeTab === "listings" ? "admin-tab--active" : ""}`}
            onClick={() => handleTabClick("listings")}
          >
            Listings ({listings.length})
          </button>
          <button
            className={`admin-tab ${activeTab === "pickups" ? "admin-tab--active" : ""}`}
            onClick={() => handleTabClick("pickups")}
          >
            Pickups ({pickups.length})
          </button>
          <button
            className={`admin-tab ${activeTab === "analytics" ? "admin-tab--active" : ""}`}
            onClick={() => handleTabClick("analytics")}
          >
            Analytics
          </button>
        </div>

        {loading ? (
          <p>Loading...</p>
        ) : (
          <>
            {activeTab === "users" && (
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Role</th>
                    <th>Rating</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => (
                    <tr key={u._id}>
                      <td>{u.name}</td>
                      <td>{u.email}</td>
                      <td>
                        <span className="role-pill">{u.role}</span>
                      </td>
                      <td>{u.averageRating > 0 ? `${u.averageRating} / 5` : "—"}</td>
                      <td>{u.isActive ? "Active" : "Suspended"}</td>
                      <td>
                        <button
                          className={`btn-suspend ${u.isActive ? "btn-suspend--active" : "btn-suspend--suspended"}`}
                          disabled={togglingId === u._id}
                          onClick={() => handleToggleStatus(u._id)}
                        >
                          {togglingId === u._id ? "..." : u.isActive ? "Suspend" : "Reactivate"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {activeTab === "listings" && (
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Food Type</th>
                    <th>Quantity</th>
                    <th>Restaurant</th>
                    <th>Status</th>
                    <th>Priority Score</th>
                  </tr>
                </thead>
                <tbody>
                  {listings.map((l) => (
                    <tr key={l._id}>
                      <td>{l.foodType}</td>
                      <td>{l.quantity}</td>
                      <td>{l.restaurant?.name || "—"}</td>
                      <td>
                        <span className={`status-badge ${statusToClass(l.status)}`}>{l.status}</span>
                      </td>
                      <td>{l.priorityScore ?? "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {activeTab === "pickups" && (
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Food Type</th>
                    <th>NGO</th>
                    <th>Volunteer</th>
                    <th>Status</th>
                    <th>Requested At</th>
                  </tr>
                </thead>
                <tbody>
                  {pickups.map((p) => (
                    <tr key={p._id}>
                      <td>{p.listing?.foodType || "—"}</td>
                      <td>{p.ngo?.name || "—"}</td>
                      <td>{p.volunteer?.name || "Unassigned"}</td>
                      <td>
                        <span className={`status-badge ${statusToClass(p.status)}`}>{p.status}</span>
                      </td>
                      <td>{new Date(p.requestedAt).toLocaleDateString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {activeTab === "analytics" && (
              <>
                {loadingAnalytics && <p>Loading analytics...</p>}
                {analyticsError && <div className="form-error">{analyticsError}</div>}

                {analytics && (
                  <>
                    <div className="stat-grid">
                      <div className="stat-card">
                        <p className="stat-card__value">{analytics.summary.totalListings}</p>
                        <p className="stat-card__label">Total Listings</p>
                      </div>
                      <div className="stat-card">
                        <p className="stat-card__value">{analytics.summary.totalMealsListed}</p>
                        <p className="stat-card__label">Meals Listed</p>
                      </div>
                      <div className="stat-card">
                        <p className="stat-card__value">{analytics.summary.totalMealsSaved}</p>
                        <p className="stat-card__label">Meals Saved</p>
                      </div>
                      <div className="stat-card">
                        <p className="stat-card__value">{analytics.summary.totalCompletedPickups}</p>
                        <p className="stat-card__label">Completed Pickups</p>
                      </div>
                      <div className="stat-card">
                        <p className="stat-card__value">{analytics.summary.activeRestaurants}</p>
                        <p className="stat-card__label">Restaurants</p>
                      </div>
                      <div className="stat-card">
                        <p className="stat-card__value">{analytics.summary.activeNGOs}</p>
                        <p className="stat-card__label">NGOs</p>
                      </div>
                      <div className="stat-card">
                        <p className="stat-card__value">{analytics.summary.activeVolunteers}</p>
                        <p className="stat-card__label">Volunteers</p>
                      </div>
                    </div>

                    <div className="chart-grid">
                      <div className="chart-card">
                        <img src={analytics.charts.monthlyDonations} alt="Monthly food listings" />
                      </div>
                      <div className="chart-card">
                        <img src={analytics.charts.topRestaurants} alt="Top donating restaurants" />
                      </div>
                      <div className="chart-card">
                        <img src={analytics.charts.foodCategories} alt="Most common food types" />
                      </div>
                      <div className="chart-card">
                        <img src={analytics.charts.statusBreakdown} alt="Listing status breakdown" />
                      </div>
                      <div className="chart-card">
                        <img src={analytics.charts.ngoPerformance} alt="NGO performance" />
                      </div>
                    </div>
                  </>
                )}
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default AdminDashboard;