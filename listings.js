import api from "./axios.js";

// Creates a new listing. formData must be a FormData instance
// (since this includes an image file, not plain JSON).
export const createListing = (formData) => {
  return api.post("/listings", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
};

// Fetches listings. Accepts optional query params like { search, status }.
export const getListings = (params = {}) => {
  return api.get("/listings", { params });
};

export const getListingById = (id) => {
  return api.get(`/listings/${id}`);
};