import axios from "axios";

const ML_SERVICE_URL = "http://127.0.0.1:8000";

export const getAnalyticsDashboard = () => {
  return axios.get(`${ML_SERVICE_URL}/analytics/dashboard/`);
};