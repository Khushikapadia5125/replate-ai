import axios from "axios";

export const SERVER_URL = "http://localhost:5000";

const api = axios.create({
  baseURL: `${SERVER_URL}/api`,
});

// Runs before every single request made with this instance.
// Attaches the saved token (if there is one) so we don't have
// to manually add the Authorization header every time.
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default api;