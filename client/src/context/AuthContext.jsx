// client/src/context/AuthContext.jsx
import { createContext, useState, useEffect, useRef } from "react";
import api from "../api/axios";
import { initializeSocket, disconnectSocket, getSocket } from "../api/socket";

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true); // Loading state it was true before
  const [socket, setSocket] = useState(null);
  const socketInitialized = useRef(false);

  // Initialize Socket.IO when user is authenticated
  // useEffect(() => {
  //   const connectSocket = async () => {
  //     if (user && !socketInitialized.current) {
  //       try {
  //         socketInitialized.current = true;
  //         const socketInstance = await initializeSocket();
  //         setSocket(socketInstance);
  //       } catch (error) {
  //         console.error("Failed to initialize Socket.IO:", error);
  //         socketInitialized.current = false;
  //       }
  //     } else if (!user && socketInitialized.current) {
  //       // Disconnect socket when user logs out
  //       disconnectSocket();
  //       setSocket(null);
  //       socketInitialized.current = false;
  //     }
  //   };

  //   connectSocket();
  // }, [user]);

  // Login function - accepts user object
  const login = (userData) => {
    setUser(userData);
    setLoading(false);
    // Socket will be initialized by useEffect when user is set
  };

  const logout = async () => {
    try {
      // Disconnect socket first
      disconnectSocket();
      setSocket(null);
      socketInitialized.current = false;

      await api.post("/auth/logout"); // backend clears cookie
      setUser(null);
      setLoading(false);
    } catch (error) {
      console.error("Logout error:", error);
      // Clear user state even if logout request fails
      disconnectSocket();
      setSocket(null);
      socketInitialized.current = false;
      setUser(null);
      setLoading(false);
    }
  };

  const fetchUser = async () => {
    try {
      setLoading(true);
      const res = await api.get("/users/me"); // protected route
      
      // Backend returns user object directly (not wrapped)
      // res.data is the user object
      if (res.data) {
        setUser(res.data);
        // Socket will be initialized by useEffect when user is set
      } else {
        setUser(null);
      }
    } catch (error) {
      // Handle auth failures
      if (error.response?.status === 401 || error.response?.status === 403) {
        // Token invalid or expired - clear user state
        disconnectSocket();
        setSocket(null);
        socketInitialized.current = false;
        setUser(null);
      } else {
        // Other errors (network, server, etc.)
        console.error("Error fetching user:", error);
        setUser(null);
      }
    } finally {
      setLoading(false);
    }
  };


  // Run once on mount to fetch the user // this part never removed
useEffect(() => {
  const initializeAuth = async () => {
    await fetchUser(); // hydrate user state from backend
  };
  initializeAuth();
}, []);

// Initialize or disconnect socket whenever user changes
useEffect(() => {
  const connectSocket = async () => {
    if (user && !socketInitialized.current) {
      try {
        socketInitialized.current = true;
        const socketInstance = await initializeSocket();
        setSocket(socketInstance);
      } catch (error) {
        console.error("Failed to initialize Socket.IO:", error);
        socketInitialized.current = false;
      }
    } else if (!user && socketInitialized.current) {
      disconnectSocket();
      setSocket(null);
      socketInitialized.current = false;
    }
  };

  connectSocket();
}, [user]);

  // useEffect(() => {
  //   const setupSocket = async () => {
  //     if (user && !socketInitialized.current) {
  //       try {
  //         socketInitialized.current = true;
  //         const socketInstance = await initializeSocket();
  //         setSocket(socketInstance);
  //       } catch (error) {
  //         console.error("Socket init failed:", error);
  //         socketInitialized.current = false;
  //       }
  //     } else if (!user && socketInitialized.current) {
  //       disconnectSocket();
  //       setSocket(null);
  //       socketInitialized.current = false;
  //     }
  //   };
  //   setupSocket();
  // }, [user]);

  return (
    <AuthContext.Provider value={{ user, login, logout, fetchUser, loading, socket }}>
      {children}
    </AuthContext.Provider>
  );
};
