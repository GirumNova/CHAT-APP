import express from "express";
import { signup, login, logout, getToken } from "../controllers/authController.js";
import verifyToken from "../middleware/verifyToken.js";
const router = express.Router();

router.post("/signup", signup);
router.post("/login", login);
router.post("/logout", verifyToken, logout);
router.get("/token", verifyToken, getToken);

export default router;
