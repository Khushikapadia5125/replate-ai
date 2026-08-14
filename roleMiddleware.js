// Usage: router.post("/", protect, authorizeRoles("Restaurant"), createListing)
// Pass one or more allowed roles as arguments.
export const authorizeRoles = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      res.status(403);
      return next(
        new Error(
          `Access denied. This action requires one of these roles: ${allowedRoles.join(", ")}`
        )
      );
    }
    next();
  };
};
