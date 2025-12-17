// client/src/api/socket.js
import { io } from "socket.io-client";
import api from "./axios";

let socket = null;
let reconnectTimeout = null;

// Socket server URL
const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || "http://localhost:4000";

/**
 * Initialize Socket.IO connection with JWT
 * @param {function} onStatusChange - callback for connection status updates
 * @returns {Promise<Socket>} Socket instance
 */
export const initializeSocket = async (onStatusChange = () => { }) => {
  if (socket?.connected) return socket;

  try {
    let token = await getValidToken();

    socket = io(`${SOCKET_URL}/chat`, {
      auth: { token },
      transports: ["websocket", "polling"],
      reconnection: false, // we handle reconnection manually
    });

    socket.on("connect", () => {
      console.log("Socket.IO connected:", socket.id);
      onStatusChange("connected");
      clearTimeout(reconnectTimeout);
    });

    socket.on("disconnect", (reason) => {
      console.warn("Socket.IO disconnected:", reason);
      onStatusChange("disconnected");
      // Only reconnect if not explicitly disconnected by server or client
      if (reason !== "io server disconnect" && reason !== "io client disconnect") {
        attemptReconnect(onStatusChange);
      }
    });

    socket.on("connect_error", async (error) => {
      console.error("Socket.IO connect_error:", error.message || error);
      const msg = error.message || "";
      if (msg === "Authentication error" || msg === "INVALID_TOKEN" || msg === "NO_TOKEN") {
        // Try refreshing token
        try {
          const newToken = await refreshToken();
          socket.auth.token = newToken;
          socket.connect();
        } catch (err) {
          console.error("Token refresh failed:", err);
          // Fatal auth error: Do NOT reconnect
          onStatusChange("auth_error");
          // Ensure we don't hold a reference
          socket = null;
        }
      } else {
        attemptReconnect(onStatusChange);
      }
    });

    socket.on("error", (error) => {
      console.error("Socket.IO error:", error);
      onStatusChange("error");
    });

    return socket;
  } catch (err) {
    console.error("Error initializing socket:", err);
    onStatusChange("init_error");
    throw err;
  }
};

/**
 * Attempt reconnection with backoff
 * @param {function} onStatusChange
 */
const attemptReconnect = (onStatusChange) => {
  if (reconnectTimeout) return; // prevent multiple timeouts

  reconnectTimeout = setTimeout(async () => {
    reconnectTimeout = null;
    console.log("Attempting to reconnect...");
    onStatusChange("reconnecting");

    try {
      await initializeSocket(onStatusChange);
    } catch (err) {
      console.error("Reconnection attempt failed:", err);
      attemptReconnect(onStatusChange);
    }
  }, 3000); // retry every 3 seconds
};

/**
 * Get a valid token from backend
 * @returns {Promise<string>}
 */
const getValidToken = async () => {
  const res = await api.get("/auth/token");
  if (!res?.data?.token) throw new Error("No token received from server");
  return res.data.token;
};

/**
 * Refresh token if expired
 * @returns {Promise<string>}
 */
const refreshToken = async () => {
  const res = await api.post("/auth/refresh"); // adjust according to your backend
  if (!res?.data?.token) throw new Error("Failed to refresh token");
  return res.data.token;
};

/**
 * Get current socket instance if connected
 * @returns {Socket|null}
 */
export const getSocket = () => (socket?.connected ? socket : null);

/**
 * Disconnect Socket.IO
 */
export const disconnectSocket = () => {
  if (socket) {
    socket.disconnect();
    socket = null;
    clearTimeout(reconnectTimeout);
  }
};

export default { initializeSocket, getSocket, disconnectSocket };
