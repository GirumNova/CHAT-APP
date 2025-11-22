// middleware/verifyToken.js
import jwt from "jsonwebtoken";

// Helper function to verify JWT token (can be used by both Express and Socket.IO)
export const verifyJWT = (token) => {
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    return { success: true, userId: decoded.id };
  } catch (err) {
    return { success: false, error: err };
  }
};

const verifyToken = (req, res, next) => {
  try {
    const token = req.cookies.token; // ✅ get token from cookie
    if (!token) return res.status(401).json({ message: "Access denied" });

    const result = verifyJWT(token);
    if (!result.success) {
      return res.status(403).json({ message: "Invalid or expired token" });
    }
    req.userId = result.userId;
    next();
  } catch (err) {
    return res.status(403).json({ message: "Invalid or expired token" });
  }
};

export default verifyToken;
