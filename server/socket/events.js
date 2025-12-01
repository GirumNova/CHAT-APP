// server/socket/events.js
import Message from "../models/Message.js";

/**
 * Handle message-related socket events
 * @param {Socket} socket - Socket instance
 * @param {Server} io - Socket.IO server instance
 * @param {Map} onlineUsers - Map of userId -> socketId
 */
export const handleMessageEvents = (socket, io, onlineUsers) => {
  const userId = socket.userId;

  socket.on("send_message", async ({ toUserId, content, type }) => {
    try {
      // Create message with initial status
      const newMessage = new Message({
        senderId: userId,
        receiverId: toUserId,
        content,
        type: type || "text",
        status: "sent",
      });
      await newMessage.save();

      // Emit to sender for confirmation
      socket.emit("message_sent", newMessage);

      // Check if receiver is online
      const receiverSocketId = onlineUsers.get(toUserId);
      if (receiverSocketId) {
        // Receiver is online - mark as delivered and emit
        newMessage.status = "delivered";
        await newMessage.save();
        
        io.to(receiverSocketId).emit("receive_message", newMessage);
        
        // Notify sender that message was delivered
        socket.emit("message_delivered", { messageId: newMessage._id, toUserId });
      }
      // If receiver is offline, message remains as "sent" until they come online
    } catch (err) {
      console.error("Message send error:", err);
      socket.emit("message_error", { error: "Failed to send message" });
    }
  });

  socket.on("read_message", async ({ fromUserId }) => {
    try {
      // Use updateMany with proper query to avoid race conditions
      // Only update messages that are currently "delivered" to prevent race conditions
      const updateResult = await Message.updateMany(
        { 
          senderId: fromUserId, 
          receiverId: userId, 
          status: "delivered" // Only update delivered messages
        },
        { $set: { status: "read" } }
      );

      // Only notify sender if messages were actually updated
      if (updateResult.modifiedCount > 0) {
        const senderSocketId = onlineUsers.get(fromUserId);
        if (senderSocketId) {
          io.to(senderSocketId).emit("messages_read", { 
            byUserId: userId,
            count: updateResult.modifiedCount,
          });
        }
        console.log(`User ${userId} read ${updateResult.modifiedCount} messages from ${fromUserId}`);
      }
    } catch (err) {
      console.error("Error updating message status:", err);
      socket.emit("message_error", { error: "Failed to update message status" });
    }
  });
};

/**
 * Handle typing indicator events
 * @param {Socket} socket - Socket instance
 * @param {Server} io - Socket.IO server instance
 * @param {Map} onlineUsers - Map of userId -> socketId
 */
export const handleTypingEvents = (socket, io, onlineUsers) => {
  const userId = socket.userId;

  socket.on("typing_start", ({ toUserId }) => {
    const receiverSocketId = onlineUsers.get(toUserId);
    if (receiverSocketId) {
      io.to(receiverSocketId).emit("typing_start", { fromUserId: userId });
    }
  });

  socket.on("typing_stop", ({ toUserId }) => {
    const receiverSocketId = onlineUsers.get(toUserId);
    if (receiverSocketId) {
      io.to(receiverSocketId).emit("typing_stop", { fromUserId: userId });
    }
  });
};
