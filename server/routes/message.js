// server/routes/message.js
import express from "express";
import verifyToken from "../middleware/verifyToken.js";
import { getMessages, sendMessage, startConversation, getConversations } from "../controllers/messageController.js";

const router = express.Router();

// Get active conversations (Must be before /:userId)
router.get("/conversations", verifyToken, getConversations);

// Fetch chat history with a specific user
router.get("/:userId", verifyToken, getMessages);
// Create new conversation
router.post("/start", verifyToken, startConversation);
// Send message
router.post("/", verifyToken, sendMessage);

export default router;
