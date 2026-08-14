import api from "./axios.js";

export const getMyNotifications = () => {
  return api.get("/notifications");
};

export const markNotificationRead = (id) => {
  return api.put(`/notifications/${id}/read`);
};

export const markAllNotificationsRead = () => {
  return api.put("/notifications/read-all");
};