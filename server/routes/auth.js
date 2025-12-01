import express from "express";
import { signup, login, logout, getToken, forgotPassword, resetPassword } from "../controllers/authController.js";
import { forgotPasswordLimiter, resetPasswordLimiter } from "../middleware/rateLimit.js";

import verifyToken from "../middleware/verifyToken.js";
const router = express.Router();

router.post("/signup", signup);
router.post("/login", login);
router.post("/logout", verifyToken, logout);
router.get("/token", verifyToken, getToken);
router.post("/forgot-password", forgotPasswordLimiter, forgotPassword);
router.post("/reset-password", resetPasswordLimiter, resetPassword); // ✅ Added rate limiting

export default router;
