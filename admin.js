import api from "./axios.js";

export const getAllUsers = () => {
  return api.get("/admin/users");
};

export const toggleUserStatus = (userId) => {
  return api.put(`/admin/users/${userId}/toggle-status`);
};