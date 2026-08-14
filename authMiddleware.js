import jwt from "jsonwebtoken";

// Protects routes - only allows requests with a valid JWT through
export const protect = async (req, res, next) => {
  let token;

  // Expecting header: Authorization: Bearer <token>
  const authHeader = req.headers.authorization;

  if (authHeader && authHeader.startsWith("Bearer")) {
    try {
      token = authHeader.split(" ")[1];

      const decoded = jwt.verify(token, process.env.JWT_SECRET);

      // Attach decoded payload (id, role) to req.user for use in controllers
      req.user = decoded;

      next();
    } catch (error) {
      res.status(401);
      next(new Error("Not authorized, token invalid or expired"));
    }
  } else {
    res.status(401);
    next(new Error("Not authorized, no token provided"));
  }
};
