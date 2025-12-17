// server/socket/events.js
import { MessageService } from "../services/messageService.js";
import { getSocketService } from "../services/socketService.js";

const REDIS_RATE_LIMIT_KEY_PREFIX = "chat_rate:"; // Redis key prefix for rate limiting

/**
 * Structured Logger Helper
 */
const logSocketEvent = (event, userId, meta = {}) => {
  const timestamp = new Date().toISOString();
  console.log(JSON.stringify({
    timestamp,
    service: "socket",
    event,
    userId,
    ...meta
  }));
};

/**
 * Handle message-related socket events
 * @param {Socket} socket - Socket instance
 * @param {Namespace} chatNamespace - (Deprecated in favor of SocketService, but kept for signature)
 * @param {Map} onlineUsers - Map of userId -> Set(socketId) (per-node)
 * @param {Map} rateLimitMap - Map of userId -> timestamps
 * @param {number} MAX_MESSAGES 
 * @param {number} TIME_INTERVAL 
 * @param {Redis} redisRateLimit 
 */
export const handleMessageEvents = (socket, chatNamespace, onlineUsers, rateLimitMap, MAX_MESSAGES, TIME_INTERVAL, redisRateLimit) => {
  const userId = socket.userId;
  if (!userId) return;

  const socketService = getSocketService();

  // --- Send message handler ---
  socket.on("send_message", async ({ toUserId, content, type, conversationId, clientTempId }) => {
    try {
      // 1. Use Service to Create Message
      const newMessage = await MessageService.createMessage({
        senderId: userId,
        receiverId: toUserId,
        content,
        type,
        conversationId
      });

      // 2. Emit Updates via SocketService
      // A. Update Conversation Lists
      socketService.emitConversationUpdate(userId, toUserId, {
        conversationId,
        lastMessage: newMessage.content, // SanitizeHtml is done in service
        lastMessageTime: newMessage.timestamp,
        otherUserId: userId // For the receiver
      });

      // B. Confirm to Sender (namespace-level)
      socketService.emitToUser(userId, "message_sent", { ...newMessage.toObject(), clientTempId });

      // C. Send to Receiver (Real-time)
      socketService.emitToUser(toUserId, "receive_message", newMessage);

      logSocketEvent("send_message", userId, { toUserId, messageId: newMessage._id });

    } catch (err) {
      console.error("Message send error:", err);
      socket.emit("message_error", { error: err.message || "Failed to send message" });
      logSocketEvent("send_message_error", userId, { error: err.message });
    }
  });

  // --- Read receipts ---
  socket.on("read_message", async ({ fromUserId, messageIds }) => {
    try {
      const count = await MessageService.markMessagesAsRead(userId, fromUserId, messageIds);

      if (count > 0) {
        socketService.emitMessagesRead(fromUserId, userId, messageIds);
        logSocketEvent("read_message", userId, { fromUserId, count });
      }
    } catch (err) {
      console.error("Error updating message status:", err);
    }
  });
};

/**
 * Handle typing indicator events
 */
export const handleTypingEvents = (socket) => {
  const userId = socket.userId;
  if (!userId) return;

  const socketService = getSocketService();

  socket.on("typing_start", ({ toUserId }) => {
    socketService.emitTyping(userId, toUserId, true);
  });

  socket.on("typing_stop", ({ toUserId }) => {
    socketService.emitTyping(userId, toUserId, false);
  });
};

/**
 * Handle WebRTC signaling events
 */
export const handleCallEvents = (socket) => {
  const userId = socket.userId;
  if (!userId) return;

  const socketService = getSocketService();

  // 1. Call Request (Offer)
  socket.on("call_request", ({ toUserId, offer, isVideo }) => {
    socketService.emitToUser(toUserId, "call_request", {
      fromUserId: userId,
      offer,
      isVideo
    });
    logSocketEvent("call_request", userId, { toUserId, isVideo });
  });

  // 2. Call Answer
  socket.on("call_answer", ({ toUserId, answer }) => {
    socketService.emitToUser(toUserId, "call_answer", {
      fromUserId: userId,
      answer
    });
    logSocketEvent("call_answer", userId, { toUserId });
  });

  // 3. ICE Candidate
  socket.on("ice_candidate", ({ toUserId, candidate }) => {
    socketService.emitToUser(toUserId, "ice_candidate", {
      fromUserId: userId,
      candidate
    });
    // Optional: Log candidates? might be too noisy. Leaving out for now or debug level.
  });

  // 4. End Call / Reject
  socket.on("call_end", ({ toUserId }) => {
    socketService.emitToUser(toUserId, "call_end", {
      fromUserId: userId
    });
    logSocketEvent("call_end", userId, { toUserId });
  });
};
