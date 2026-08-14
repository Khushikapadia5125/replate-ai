import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

// Usage:
// <ProtectedRoute allowedRoles={["Restaurant"]}><RestaurantDashboard /></ProtectedRoute>
// Omit allowedRoles to just require "any logged-in user".
const ProtectedRoute = ({ children, allowedRoles }) => {
  const { user, loading } = useAuth();

  if (loading) return <p>Loading...</p>;

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }

  return children;
};

export default ProtectedRoute;
