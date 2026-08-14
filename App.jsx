import { Routes, Route, Navigate } from "react-router-dom";
import { useAuth } from "./context/AuthContext.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import Home from "./pages/Home";
import Login from "./pages/Login.jsx";
import Register from "./pages/Register.jsx";
import RestaurantDashboard from "./pages/RestaurantDashboard.jsx";
import NgoDashboard from "./pages/NgoDashboard.jsx";
import VolunteerDashboard from "./pages/VolunteerDashboard.jsx";
import AdminDashboard from "./pages/AdminDashboard.jsx";

const roleHomeRoutes = {
  Restaurant: "/restaurant",
  NGO: "/ngo",
  Volunteer: "/volunteer",
  Admin: "/admin",
};

// Redirects "/" to the correct dashboard if logged in, otherwise to /login
const Landing = () => {
    const { user } = useAuth();

    if(user){
        return <Navigate to={roleHomeRoutes[user.role]} replace />;
    }

    return <Home />;
};

function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      <Route
        path="/restaurant"
        element={
          <ProtectedRoute allowedRoles={["Restaurant"]}>
            <RestaurantDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/ngo"
        element={
          <ProtectedRoute allowedRoles={["NGO"]}>
            <NgoDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/volunteer"
        element={
          <ProtectedRoute allowedRoles={["Volunteer"]}>
            <VolunteerDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin"
        element={
          <ProtectedRoute allowedRoles={["Admin"]}>
            <AdminDashboard />
          </ProtectedRoute>
        }
      />

      {/* Catch-all - redirect unknown routes to home */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
