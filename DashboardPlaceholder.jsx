import { useAuth } from "../context/AuthContext.jsx";
import { useNavigate } from "react-router-dom";

const DashboardPlaceholder = ({ roleName }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <div style={{ padding: "3rem", fontFamily: "var(--font-body)" }}>
      <h1>{roleName} Dashboard</h1>
      <p>Logged in as: {user?.name} ({user?.email})</p>
      <p style={{ color: "var(--color-charcoal-soft)" }}>
        This dashboard will be built out in the next steps.
      </p>
      <button className="form-submit" style={{ maxWidth: "150px" }} onClick={handleLogout}>
        Log out
      </button>
    </div>
  );
};

export default DashboardPlaceholder;
