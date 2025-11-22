import Message from "../models/Message.js";

export const handleMessageEvents = (socket, io, onlineUsers) => {
  const userId = socket.userId;

  socket.on("send_message", async ({ toUserId, content, type }) => {
    try {
      const newMessage = new Message({
        senderId: userId,
        receiverId: toUserId,
        content,
        type: type || "text",
      });
      await newMessage.save();

      const receiverSocketId = onlineUsers.get(toUserId);
      if (receiverSocketId) {
        io.to(receiverSocketId).emit("receive_message", newMessage);
        newMessage.status = "delivered";
        await newMessage.save();
      }

      socket.emit("message_sent", newMessage);
    } catch (err) {
      console.error("Message send error:", err);
    }
  });

  socket.on("read_message", async ({ fromUserId }) => {
    try {
      await Message.updateMany(
        { senderId: fromUserId, receiverId: userId, status: "delivered" },
        { $set: { status: "read" } }
      );

      const senderSocketId = onlineUsers.get(fromUserId);
      if (senderSocketId) {
        io.to(senderSocketId).emit("messages_read", { byUserId: userId });
      }

      console.log(`User ${userId} read messages from ${fromUserId}`);
    } catch (err) {
      console.error("Error updating message status:", err);
    }
  });
};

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
