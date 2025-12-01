// client/src/api/socket.js
import { io } from "socket.io-client";
import api from "./axios";

let socket = null;

// Get Socket.IO server URL from environment variable or use default
const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || "http://localhost:4000";

/**
 * Initialize Socket.IO connection with authentication
 * @returns {Promise<Socket>} Socket instance
 */
export const initializeSocket = async () => {
  // If socket already exists and is connected, return it
  if (socket?.connected) {
    return socket;
  }

  try {
    // Get token from backend endpoint
    const tokenRes = await api.get("/auth/token");
    const token = tokenRes.data.token;

    if (!token) {
      throw new Error("No token received from server");
    }

    // Connect to Socket.IO server
    socket = io(SOCKET_URL, {
      auth: {
        token: token,
      },
      transports: ["websocket", "polling"], // Fallback to polling if websocket fails
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionAttempts: 5,
      reconnectionDelayMax: 5000,
    });

    // Handle connection events
    socket.on("connect", () => {
      console.log("Socket.IO connected:", socket.id);
    });

    socket.on("disconnect", (reason) => {
      console.log("Socket.IO disconnected:", reason);
    });

    socket.on("connect_error", (error) => {
      console.error("Socket.IO connection error:", error);
      // If authentication fails, clear socket
      if (error.message === "Authentication error") {
        socket = null;
      }
    });

    socket.on("error", (error) => {
      console.error("Socket.IO error:", error);
    });

    return socket;
  } catch (error) {
    console.error("Error initializing Socket.IO:", error);
    throw error;
  }
};

/**
 * Get current socket instance (if connected)
 * @returns {Socket|null} Socket instance or null
 */
export const getSocket = () => {
  return socket?.connected ? socket : null;
};

/**
 * Disconnect Socket.IO connection
 */
export const disconnectSocket = () => {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
};

export default { initializeSocket, getSocket, disconnectSocket };
