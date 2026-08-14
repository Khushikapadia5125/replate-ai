import api from "./axios.js";

export const createReview = (payload) => {
  return api.post("/reviews", payload);
};

export const getReviewsForUser = (userId) => {
  return api.get(`/reviews/user/${userId}`);
};