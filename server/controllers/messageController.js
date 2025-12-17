// server/controllers/messageController.js
import { MessageService } from "../services/messageService.js";
import { getSocketService } from "../services/socketService.js";

// Start or get conversation
export const startConversation = async (req, res) => {
  try {
    const { userId: targetUserId } = req.body;
    const currentUserId = req.userId;

    const conversation = await MessageService.startConversation(currentUserId, targetUserId);

    res.status(200).json({
      success: true,
      data: {
        conversationId: conversation._id,
        ...conversation.toObject()
      }
    });

  } catch (err) {
    console.error("Error starting conversation:", err);
    res.status(500).json({ message: "Server error" });
  }
};

// Get messages for a contact
export const getMessages = async (req, res) => {
  try {
    const { userId: contactId } = req.params;
    const { page = 1, limit = 20 } = req.query;
    const currentUserId = req.userId;

    const result = await MessageService.getMessages({
      userId: currentUserId,
      contactId,
      page: parseInt(page),
      limit: parseInt(limit)
    });

    res.json(result);

  } catch (err) {
    console.error("Error fetching messages:", err);
    res.status(500).json({ message: "Server error" });
  }
};

// Send message via HTTP (optional fallback)
export const sendMessage = async (req, res) => {
  try {
    const { toUserId, content, type } = req.body;
    const currentUserId = req.userId;

    // 1. Get or create conversation (if needed, or pass conversationId)
    // Ideally frontend sends conversationId. If not, auto-create.
    let { conversationId } = req.body;
    if (!conversationId) {
      const conv = await MessageService.startConversation(currentUserId, toUserId);
      conversationId = conv._id;
    }

    // 2. Use Service
    const newMessage = await MessageService.createMessage({
      senderId: currentUserId,
      receiverId: toUserId,
      content,
      type,
      conversationId
    });

    // 3. Emit via SocketService (Hybrid approach: HTTP trigger, Socket broadcast)
    try {
      const socketService = getSocketService();
      socketService.emitConversationUpdate(currentUserId, toUserId, {
        conversationId,
        lastMessage: newMessage.content,
        lastMessageTime: newMessage.timestamp,
        otherUserId: currentUserId
      });
      socketService.emitToUser(toUserId, "receive_message", newMessage);
    } catch (e) {
      console.warn("Socket emit failed from HTTP controller:", e.message);
    }

    res.status(201).json({
      success: true,
      message: "Message sent successfully",
      data: newMessage,
    });

  } catch (err) {
    console.error("Error sending message:", err);
    res.status(500).json({ message: "Server error" });
  }
};

// Get all conversations
export const getConversations = async (req, res) => {
  try {
    const currentUserId = req.userId;
    const data = await MessageService.getConversations(currentUserId);
    res.json({ success: true, data });
  } catch (err) {
    console.error("Error fetching conversations:", err);
    res.status(500).json({ message: "Server error fetching conversations" });
  }
};

