// client/src/context/AuthContext.jsx
import { createContext, useState, useEffect, useRef } from "react";
import api from "../api/axios";
import { initializeSocket, disconnectSocket } from "../api/socket";

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [socket, setSocket] = useState(null);
  const [error, setError] = useState(null); // UI feedback for socket/auth issues
  const socketInitialized = useRef(false);

  /** ------------------------ LOGIN / LOGOUT ------------------------ */
  const login = (userData) => {
    setUser(userData);
    setLoading(false);
  };

  const logout = async () => {
    try {
      if (socket) {
        socket.emit("update_user_status", { status: "offline" });
        disconnectSocket();
        setSocket(null);
        socketInitialized.current = false;
      }

      await api.post("/auth/logout"); // backend clears cookie
      setUser(null);
      setLoading(false);
    } catch (err) {
      console.error("Logout error:", err);
      disconnectSocket();
      setSocket(null);
      socketInitialized.current = false;
      setUser(null);
      setLoading(false);
    }
  };

  /** ------------------------ FETCH USER ------------------------ */
  const fetchUser = async () => {
    try {
      setLoading(true);
      const res = await api.get("/users/me");
      if (res.data) setUser(res.data);
      else setUser(null);
    } catch (err) {
      if (err.response?.status === 401 || err.response?.status === 403) {
        disconnectSocket();
        setSocket(null);
        socketInitialized.current = false;
        setUser(null);
      } else {
        console.error("Error fetching user:", err);
        setUser(null);
      }
    } finally {
      setLoading(false);
    }
  };

  /** ------------------------ SOCKET HELPERS ------------------------ */
  const attachSocketListeners = (socketInstance) => {
    if (!socketInstance) return;

    // Socket event listeners (placeholders)
    const events = [
      "receive_message",
      "message_sent",
      "message_delivered",
      "messages_read",
      "typing_start",
      "typing_stop",
      "update_user_status",
    ];

    // Remove previous listeners to avoid duplicates
    events.forEach((ev) => socketInstance.removeAllListeners(ev));

    // Re-attach all listeners
    socketInstance.on("receive_message", (msg) => {});
    socketInstance.on("message_sent", (msg) => {});
    socketInstance.on("message_delivered", (data) => {});
    socketInstance.on("messages_read", (data) => {});
    socketInstance.on("typing_start", (data) => {});
    socketInstance.on("typing_stop", (data) => {});
    socketInstance.on("update_user_status", (data) => {});

    // Connection error handling
    socketInstance.on("connect_error", (err) => {
      console.error("Socket connection error:", err.message);
      if (err.message.includes("Authentication")) {
        setError("Session expired. Please login again.");
      } else {
        setError("Connection error. Retrying...");
      }
    });

    // Reconnect handling with listener re-attachment
    socketInstance.io.on("reconnect_attempt", async () => {
      try {
        const res = await api.get("/auth/refresh-token");
        socketInstance.auth = { token: res.data.accessToken };
        setError(null); // clear previous errors
      } catch (err) {
        console.error("Token refresh failed during reconnect:", err);
        setError("Session expired. Please login again.");
      }
    });

    socketInstance.io.on("reconnect", () => {
      console.log("Socket reconnected");
      attachSocketListeners(socketInstance); // re-attach all listeners
      socketInstance.emit("update_user_status", { status: "online" });
      setError(null);
    });

    // Ensure offline status on disconnect
    socketInstance.on("disconnect", (reason) => {
      console.log("Socket disconnected:", reason);
      socketInstance.emit("update_user_status", { status: "offline" });
    });
  };

  /** ------------------------ SOCKET INITIALIZATION ------------------------ */
  useEffect(() => {
    const connectSocket = async () => {
      if (user && !socketInitialized.current) {
        try {
          socketInitialized.current = true;
          const socketInstance = await initializeSocket(); // send JWT inside
          setSocket(socketInstance);
          attachSocketListeners(socketInstance);
          socketInstance.emit("update_user_status", { status: "online" });
        } catch (err) {
          console.error("Failed to initialize Socket.IO:", err);
          socketInitialized.current = false;
          setError("Socket initialization failed. Retrying in 3s...");
          setTimeout(connectSocket, 3000); // retry initialization
        }
      } else if (!user && socketInitialized.current) {
        if (socket) {
          socket.emit("update_user_status", { status: "offline" });
          disconnectSocket();
          setSocket(null);
          socketInitialized.current = false;
        }
      }
    };

    connectSocket();
  }, [user]);

  /** ------------------------ INITIAL USER FETCH ------------------------ */
  useEffect(() => {
    const initializeAuth = async () => {
      await fetchUser();
    };
    initializeAuth();
  }, []);

  /** ------------------------ PROVIDER ------------------------ */
  return (
    <AuthContext.Provider
      value={{
        user,
        login,
        logout,
        fetchUser,
        loading,
        socket,
        error,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
