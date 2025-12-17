// server/socket/index.js
import { Server } from "socket.io";
import { createClient } from "redis";
import { createAdapter } from "@socket.io/redis-adapter";
import User from "../models/User.js";
import Message from "../models/Message.js";
import { verifyJWT } from "../middleware/verifyToken.js";
import { handleMessageEvents, handleTypingEvents, handleCallEvents } from "./events.js";
import { initSocketService } from "../services/socketService.js";
import Redis from "ioredis";
import dotenv from "dotenv";
dotenv.config();

/**
 * Initialize Socket.IO server (Redis adapter optional)
 * @param {http.Server} server - HTTP server instance
 */
export const initializeSocket = async (server) => {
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

  // Initialize Socket Service Singleton
  initSocketService(io);

  // --- Optional Redis adapter setup (works for single-node and multi-node) ---
  const REDIS_URL = process.env.REDIS_URL || process.env.REDIS || null;
  let redisRateLimit = null;
  if (REDIS_URL) {
    try {
      const pubClient = createClient({ url: REDIS_URL });
      const subClient = pubClient.duplicate();

      await pubClient.connect();
      await subClient.connect();

      io.adapter(createAdapter(pubClient, subClient));
      console.log("Socket.IO Redis adapter configured.");
    } catch (err) {
      console.error("Failed to initialize Redis adapter for Socket.IO:", err);
      // continue without adapter (single-node behaviour)
    }
  } else {
    console.log("No REDIS_URL provided — running Socket.IO without Redis adapter (single-node behavior).");
  }

  io.on("connection_error", (err) => {
    console.log("Socket connection error:", err.message);
  });

  // in-process map: userId -> Set(socketId). This is per-node.
  const onlineUsers = new Map();

  // --- Rate limiting map (per-user, cross-socket per node)
  const rateLimitMap = new Map(); // userId -> array of timestamps
  const MAX_MESSAGES = 300;       // max messages
  const TIME_INTERVAL = 2000;     // 2 seconds

  // --- /chat namespace ---
  const chatNamespace = io.of("/chat");

  // JWT middleware for /chat namespace
  chatNamespace.use((socket, next) => {
    const token = socket.handshake.auth?.token || socket.handshake.headers?.authorization;
    if (!token) return next(new Error("NO_TOKEN"));

    const result = verifyJWT(token);
    if (!result.success) return next(new Error("INVALID_TOKEN"));

    socket.userId = result.userId;
    next();
  });

  // REMOVE default namespace behavior that duplicates connections.
  // If you still want a default namespace for tests, keep it minimal and do not join rooms or update DB.
  // For production we avoid duplicate joins/DB churn on default namespace.


  // --- /chat namespace connection handler ---

  chatNamespace.on("connection", async (socket) => {
    const userId = socket.userId;
    if (!userId) {
      socket.disconnect(true);
      return;
    }

    // join user's personal room in this namespace (multi-device)
    socket.join(userId);

    // track sockets per user in this node
    if (!onlineUsers.has(userId)) onlineUsers.set(userId, new Set());
    onlineUsers.get(userId).add(socket.id);

    // update DB once per-user when they truly become online on this node
    // If user was not present in any set, we mark online
    try {
      await User.findByIdAndUpdate(userId, {
        onlineStatus: true,
        lastSeen: new Date(),
      });

      // notify friends on chatNamespace (cross-node notifications of events will be routed via Redis adapter)
      const user = await User.findById(userId).select("friends");
      if (user && Array.isArray(user.friends)) {
        user.friends.forEach(friendId => {
          chatNamespace.to(friendId.toString()).emit("update_user_status", { userId, onlineStatus: true });
        });
      }
    } catch (err) {
      console.error("Error updating user online status on connect:", err);
    }

    console.log(`(Chat namespace) User connected: ${userId} (socket: ${socket.id})`);

    // --- OFFLINE MESSAGE QUEUE delivered once here (per-connection) ---
    // This will deliver messages to the specific socket that just connected.
    try {
      const undeliveredMessages = await Message.find({
        receiverId: userId,
        status: "sent",
      }).sort({ timestamp: 1 });

      if (undeliveredMessages.length > 0) {
        undeliveredMessages.forEach(msg => {
          socket.emit("receive_message", msg);
        });
        console.log(`Delivered ${undeliveredMessages.length} offline messages to ${userId} on socket ${socket.id}`);
      }
    } catch (err) {
      console.error(`Error fetching offline messages for ${userId}:`, err);
    }

    // Pass chatNamespace and onlineUsers so events behave consistently
    handleMessageEvents(socket, chatNamespace, onlineUsers, rateLimitMap, MAX_MESSAGES, TIME_INTERVAL, redisRateLimit);
    handleTypingEvents(socket, chatNamespace);
    handleCallEvents(socket);

    socket.on("disconnect", async (reason) => {
      // remove socket from map
      const userSockets = onlineUsers.get(userId);
      if (userSockets) {
        userSockets.delete(socket.id);

        // if no sockets left for this user on this node, schedule a small delay then mark offline (avoids flapping)
        if (userSockets.size === 0) {
          onlineUsers.delete(userId);

          // small delay to avoid transient offline states during quick reconnects
          setTimeout(async () => {
            // if still no sockets for user on this node, update DB and notify friends
            if (!onlineUsers.has(userId)) {
              try {
                await User.findByIdAndUpdate(userId, {
                  onlineStatus: false,
                  lastSeen: new Date(),
                });

                const user = await User.findById(userId).select("friends");
                if (user && Array.isArray(user.friends)) {
                  user.friends.forEach(friendId => {
                    chatNamespace.to(friendId.toString()).emit("update_user_status", { userId, onlineStatus: false });
                  });
                }

                console.log(`(Chat namespace) User disconnected: ${userId}`);
              } catch (err) {
                console.error("Error updating user offline status on disconnect:", err);
              }
            }
          }, 2000);
        }
      }
    });
  });

  return io;
};
