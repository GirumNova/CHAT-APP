import express from "express";
import http from "http";
import dotenv from "dotenv";
import cors from "cors";
import path from "path";
import { Server } from "socket.io";
import connectDB from "./config/db.js";
import authRoutes from "./routes/auth.js";
import userRoutes from "./routes/user.js";
import messageRoutes from "./routes/message.js";
import verifyToken from "./middleware/verifyToken.js";
import Message from "./models/Message.js";
import User from "./models/User.js"; // make sure path is correct
dotenv.config();
const app = express();
const server = http.createServer(app);

app.use(cors());
app.use(express.json());


connectDB();


app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/uploads", express.static(path.join(path.resolve(), "uploads")));
app.use("/api/messages", messageRoutes);


app.get("/", (req, res) => {
  res.send("Backend running...");
});

// Initialize Socket.IO
const io = new Server(server, {
  cors: {
    origin: "*", // allow all origins for now
    methods: ["GET", "POST"],
  },
});



const onlineUsers = new Map(); // { userId: socketId }

// Authenticate each socket connection
io.use((socket, next) => {
  const token = socket.handshake.auth?.token;
  if (!token) return next(new Error("Authentication error"));
  try {
    const decoded = verifyToken(token); // returns { userId: ... }
    socket.userId = decoded.userId;     // now defined
    next();
  } catch (err) {
    next(new Error("Authentication error"));
  }
});

// When client connects
io.on("connection", (socket) => {
  const userId = socket.userId;

  // 1️⃣ Add to onlineUsers map
  onlineUsers.set(userId, socket.id);

  // 2️⃣ Mark user as online in DB
  User.findByIdAndUpdate(userId, { onlineStatus: true }).exec();

  // 3️⃣ Notify all clients this user is online
  io.emit("update_user_status", { userId, onlineStatus: true });

  console.log(`User connected: ${userId}`);

  // --- Send message event ---
  socket.on("send_message", async ({ toUserId, content, type }) => {
    try {
      const newMessage = new Message({
        senderId: userId,
        receiverId: toUserId,
        content,
        type: type || "text",
      });
      await newMessage.save();

      // Emit to receiver if online
      const receiverSocketId = onlineUsers.get(toUserId);
      if (receiverSocketId) {
        io.to(receiverSocketId).emit("receive_message", newMessage);
        newMessage.status = "delivered";
        await newMessage.save();
      }

      // Acknowledge to sender
      socket.emit("message_sent", newMessage);
    } catch (err) {
      console.error("Message send error:", err);
    }
  });

    // --- Mark message as read ---
  socket.on("read_message", async ({ fromUserId }) => {
    try {
      // Update all messages from this sender to me as 'read'
      await Message.updateMany(
        { senderId: fromUserId, receiverId: userId, status: "delivered" },
        { $set: { status: "read" } }
      );

      // Notify sender (if online) that their messages are read
      const senderSocketId = onlineUsers.get(fromUserId);
      if (senderSocketId) {
        io.to(senderSocketId).emit("messages_read", { byUserId: userId });
      }

      console.log(`User ${userId} read messages from ${fromUserId}`);
    } catch (err) {
      console.error("Error updating message status:", err);
    }
  });


  // --- Disconnect handler ---
  socket.on("disconnect", async () => {
    // Remove from onlineUsers map
    onlineUsers.delete(userId);

    // Update DB offline + lastSeen
    await User.findByIdAndUpdate(userId, {
      onlineStatus: false,
      lastSeen: new Date(),
    });

    // Notify all clients this user went offline
    io.emit("update_user_status", { userId, onlineStatus: false });

    // Typing indicators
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


    console.log(`User disconnected: ${userId}`);
  });
});


const PORT = process.env.PORT || 5000;
server.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));