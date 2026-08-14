import api from "./axios.js";

// Body: { listingId }
export const requestPickup = (listingId) => {
  return api.post("/pickups", { listingId });
};

// Role-aware: NGO sees own requests, Volunteer sees pending ones
export const getPickups = () => {
  return api.get("/pickups");
};

export const acceptPickup = (pickupId) => {
  return api.put(`/pickups/${pickupId}/accept`);
};

export const completePickup = (pickupId) => {
  return api.put(`/pickups/${pickupId}/complete`);
};