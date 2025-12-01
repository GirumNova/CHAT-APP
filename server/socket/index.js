// server/socket/index.js
import { Server } from "socket.io";
import User from "../models/User.js";
import { verifyJWT } from "../middleware/verifyToken.js";
import { handleMessageEvents, handleTypingEvents } from "./events.js";

/**
 * Initialize Socket.IO server
 * @param {http.Server} server - HTTP server instance
 */
export const initializeSocket = (server) => {
  // Get allowed origins from environment variable or use default
  const allowedOrigins = process.env.CLIENT_URL 
    ? process.env.CLIENT_URL.split(",").map(url => url.trim())
    : ["http://localhost:5173"];

  const io = new Server(server, {
    cors: { 
      origin: allowedOrigins,
      methods: ["GET", "POST"],
      credentials: true,
    },
  });

  const onlineUsers = new Map();

  // Authenticate each socket connection
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) {
      return next(new Error("Authentication error"));
    }
    
    const result = verifyJWT(token);
    if (!result.success) {
      return next(new Error("Authentication error"));
    }
    
    socket.userId = result.userId;
    next();
  });

  io.on("connection", (socket) => {
    const userId = socket.userId;
    onlineUsers.set(userId, socket.id);

    // Mark user online and notify others
    User.findByIdAndUpdate(userId, { 
      onlineStatus: true,
      lastSeen: new Date(),
    }).exec();
    
    io.emit("update_user_status", { userId, onlineStatus: true });

    console.log(`User connected: ${userId}`);

    // Handle all socket events
    handleMessageEvents(socket, io, onlineUsers);
    handleTypingEvents(socket, io, onlineUsers);

    socket.on("disconnect", async () => {
      onlineUsers.delete(userId);
      await User.findByIdAndUpdate(userId, {
        onlineStatus: false,
        lastSeen: new Date(),
      });
      io.emit("update_user_status", { userId, onlineStatus: false });
      console.log(`User disconnected: ${userId}`);
    });
  });

  return io;
};
