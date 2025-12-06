// 
import { Server } from "socket.io";
import User from "../models/User.js"; 
import Message from "../models/Message.js";
import { verifyJWT } from "../middleware/verifyToken.js";
import { handleMessageEvents, handleTypingEvents } from "./events.js";

/**
 * Initialize Socket.IO server
 * @param {http.Server} server - HTTP server instance
 */
export const initializeSocket = (server) => {
  const allowedOrigins = process.env.CLIENT_URL
    ? process.env.CLIENT_URL.split(",").map(url => url.trim())
    : ["http://localhost:5173"];

  const io = new Server(server, {
    cors: {
      origin: allowedOrigins,
      methods: ["GET", "POST"],
      credentials: true,
      allowedHeaders: ["Authorization", "Content-Type"],
    },
    pingInterval: 25000,
    pingTimeout: 60000,
  });

  io.on("connection_error", (err) => {
    console.log("Socket authentication error:", err.message);
  });

  const onlineUsers = new Map();

  // JWT middleware
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) return next(new Error("NO_TOKEN"));

    const result = verifyJWT(token);
    if (!result.success) return next(new Error("INVALID_TOKEN"));

    socket.userId = result.userId;
    next();
  });

    // --- DEFAULT NAMESPACE (/) for testing only ---
    io.on("connection", (socket) => {
      console.log(`(Default namespace) User connected: ${socket.userId}`);

      // Add disconnect log for testing
      socket.on("disconnect", () => {
        console.log(`(Default namespace) User disconnected: ${socket.userId}`);
      });
    });


  // --- /chat namespace ---
  const chatNamespace = io.of("/chat");

  chatNamespace.on("connection", async (socket) => {
    const userId = socket.userId;

    socket.join(userId);

    if (!onlineUsers.has(userId)) onlineUsers.set(userId, new Set());
    onlineUsers.get(userId).add(socket.id);

    await User.findByIdAndUpdate(userId, {
      onlineStatus: true,
      lastSeen: new Date(),
    });

    const user = await User.findById(userId).select("friends");
    user.friends.forEach(friendId => {
      chatNamespace.to(friendId.toString()).emit("update_user_status", { userId, onlineStatus: true });
    });

    console.log(`(Chat namespace) User connected: ${userId}`);

    // --- OFFLINE MESSAGE QUEUE ---
    try {
      const undeliveredMessages = await Message.find({ 
        receiverId: userId, 
        status: "sent" 
      }).sort({ timestamp: 1 });

      if (undeliveredMessages.length > 0) {
        undeliveredMessages.forEach(msg => {
          socket.emit("receive_message", msg);
        });
        console.log(`Delivered ${undeliveredMessages.length} offline messages to ${userId}`);
      }
    } catch (err) {
      console.error(`Error fetching offline messages for ${userId}:`, err);
    }

    // Handle message and typing events
    handleMessageEvents(socket, chatNamespace);
    handleTypingEvents(socket, chatNamespace);

    socket.on("disconnect", async () => {
      const userSockets = onlineUsers.get(userId);
      if (userSockets) {
        userSockets.delete(socket.id);
        if (userSockets.size === 0) {
          onlineUsers.delete(userId);

          setTimeout(async () => {
            if (!onlineUsers.has(userId)) {
              await User.findByIdAndUpdate(userId, {
                onlineStatus: false,
                lastSeen: new Date(),
              });

              user.friends.forEach(friendId => {
                chatNamespace.to(friendId.toString()).emit("update_user_status", { userId, onlineStatus: false });
              });

              console.log(`(Chat namespace) User disconnected: ${userId}`);
            }
          }, 2000);
        }
      }
    });
  });

  return io;
};
