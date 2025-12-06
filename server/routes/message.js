// server/routes/message.js
import express from "express";
import verifyToken from "../middleware/verifyToken.js";
import { getMessages, sendMessage } from "../controllers/messageController.js";

const router = express.Router();

// Fetch chat history with a specific user
router.get("/:userId", verifyToken, getMessages);

// Send message
router.post("/", verifyToken, sendMessage);

export default router;
