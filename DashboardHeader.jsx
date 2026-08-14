import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import NotificationBell from "./NotificationBell.jsx";
import "../styles/dashboard.css";

const DashboardHeader = ({ title }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <header className="dash-header">
      <div>
        <span className="dash-header__brand">RePlate AI</span>
        <h1 className="dash-header__title">{title}</h1>
      </div>
      <div className="dash-header__user">
        <NotificationBell />
        <span>{user?.name}</span>
        <button className="dash-header__logout" onClick={handleLogout}>
          Log out
        </button>
      </div>
    </header>
  );
};

export default DashboardHeader;