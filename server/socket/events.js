// server/socket/events.js
import sanitizeHtml from "sanitize-html";
import Message from "../models/Message.js";

/**
 * Handle message-related socket events
 * @param {Socket} socket - Socket instance
 * @param {Server} io - Socket.IO server instance
 * @param {Map} onlineUsers - Map of userId -> socketId(s)
 */
export const handleMessageEvents = (socket, io, onlineUsers) => {
  const userId = socket.userId;

  // Join user's personal room (all devices)
  socket.join(userId);

  // --- Rate limiting map: userId -> array of timestamps ---
  const messageTimestamps = new Map();

  // --- Send any offline messages to this user ---
  (async () => {
    try {
      const undeliveredMessages = await Message.find({
        receiverId: userId,
        status: "sent",
      }).sort({ timestamp: 1 });

      if (undeliveredMessages.length > 0) {
        undeliveredMessages.forEach(msg => socket.emit("receive_message", msg));

        // Mark as delivered
        await Message.updateMany(
          { _id: { $in: undeliveredMessages.map(m => m._id) } },
          { $set: { status: "delivered" } }
        );

        console.log(`Delivered ${undeliveredMessages.length} offline messages to ${userId}`);
      }
    } catch (err) {
      console.error("Error delivering offline messages:", err);
    }
  })();

  socket.on("send_message", async ({ toUserId, content, type }) => {
    try {
      // --- Validate message ---
      if (!toUserId || !content || !["text", "image", "file"].includes(type)) {
        return socket.emit("message_error", { error: "Invalid message data" });
      }

      // --- Sanitize message content ---
      const cleanContent = sanitizeHtml(content, {
        allowedTags: [],          // strip all HTML tags
        allowedAttributes: {},    // strip all attributes
        disallowedTagsMode: "escape",
      }).trim();

      if (!cleanContent) {
        return socket.emit("message_error", { error: "Message content is empty after sanitization" });
      }

      // Create message with sanitized content
      const newMessage = new Message({
        senderId: userId,
        receiverId: toUserId,
        content: cleanContent,
        type: type || "text",
        status: "sent",
      });
      await newMessage.save();


      // Emit to all devices of sender for confirmation
      io.to(userId).emit("message_sent", newMessage);

      // --- Room-based messaging / multi-device support ---
      const recipientSockets = onlineUsers.get(toUserId); //
      if (recipientSockets && recipientSockets.size > 0) {
        newMessage.status = "delivered";
        await newMessage.save();

        // Emit to all devices of recipient
        recipientSockets.forEach(socketId => {
          io.to(socketId).emit("receive_message", newMessage);
        });

        // Notify sender about delivery
        io.to(userId).emit("message_delivered", { messageId: newMessage._id, toUserId });
      } 
      // else message remains "sent" until recipient connects

      // If recipient offline, message remains "sent" until they connect
    } catch (err) {
      console.error("Message send error:", err);
      io.to(userId).emit("message_error", { error: "Failed to send message" });
    }
  });
  // --- Read receipts per message using bulkWrite ---
    socket.on("read_message", async ({ fromUserId, messageIds }) => {
      try {
        // --- Build filter for messages to update ---
        let filter = {
          senderId: fromUserId,
          receiverId: userId,
          status: "delivered",
        };

        // If client sends specific message IDs, filter only those
        if (Array.isArray(messageIds) && messageIds.length > 0) {
          filter._id = { $in: messageIds };
        }

        // Find messages to mark as read
        const messagesToUpdate = await Message.find(filter).select("_id");
        if (messagesToUpdate.length === 0) return;

        // Use bulkWrite for per-message update
        const bulkOps = messagesToUpdate.map(msg => ({
          updateOne: {
            filter: { _id: msg._id },
            update: { $set: { status: "read" } },
          },
        }));
        const bulkResult = await Message.bulkWrite(bulkOps);

        // Notify all sender devices
        const senderSockets = onlineUsers.get(fromUserId);
        if (senderSockets && senderSockets.size > 0) {
          senderSockets.forEach(socketId => {
            io.to(socketId).emit("messages_read", {
              byUserId: userId,
              messageIds: messagesToUpdate.map(msg => msg._id),
              count: bulkResult.modifiedCount,
            });
          });
        }

        console.log(`User ${userId} read ${bulkResult.modifiedCount} messages from ${fromUserId}`);
      } catch (err) {
        console.error("Error updating message status:", err);
        io.to(userId).emit("message_error", { error: "Failed to update message status" });
      }
    });



// --- Future improvement: Rate limiting / spam control ---
    const rateLimitMap = new Map(); // userId -> array of timestamps
    const MAX_MESSAGES = 300;         // max messages
    const TIME_INTERVAL = 2000;     // per 2 seconds

    // Wrap existing send_message event to include rate limiting
    const originalSendMessageHandler = socket.listeners("send_message")[0];
    socket.off("send_message"); // remove original temporarily

    socket.on("send_message", async (data) => {
      try {
        const now = Date.now();

        if (!rateLimitMap.has(userId)) rateLimitMap.set(userId, []);
        const timestamps = rateLimitMap.get(userId);

        // Remove old timestamps outside interval
        while (timestamps.length && now - timestamps[0] > TIME_INTERVAL) {
          timestamps.shift();
        }

        if (timestamps.length >= MAX_MESSAGES) {
          return socket.emit("message_error", { error: `Rate limit exceeded: Max ${MAX_MESSAGES} messages per ${TIME_INTERVAL / 1000} seconds.` });
        }

        // Add current timestamp
        timestamps.push(now);
        rateLimitMap.set(userId, timestamps);

        // Call original handler
        originalSendMessageHandler(data);
      } catch (err) {
        console.error("Rate limit handler error:", err);
      }
    });

};

/**
 * Handle typing indicator events
 * @param {Socket} socket - Socket instance
 * @param {Server} io - Socket.IO server instance
 */
export const handleTypingEvents = (socket, io) => {
  const userId = socket.userId;

  // Typing start event
  socket.on("typing_start", ({ toUserId }) => {
    io.to(toUserId).emit("typing_start", { fromUserId: userId });
  });

  // Typing stop event
  socket.on("typing_stop", ({ toUserId }) => {
    io.to(toUserId).emit("typing_stop", { fromUserId: userId });
  });
};
