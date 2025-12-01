// client/src/api/axios.js
import axios from "axios";

// Get API base URL from environment variable or use default
const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:4000/api";

const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true, // Required for HTTP-only cookies
});

// Response interceptor for handling authentication errors
api.interceptors.response.use(
  (response) => response, // Return successful responses as-is
  (error) => {
    // Handle 401 (Unauthorized) and 403 (Forbidden) errors
    if (error.response?.status === 401 || error.response?.status === 403) {
      // Clear any potential localStorage items (cleanup)
      localStorage.removeItem("token");
      
      // Redirect to login page if not already there
      if (window.location.pathname !== "/login" && window.location.pathname !== "/signup") {
        window.location.href = "/login";
      }
    }
    return Promise.reject(error);
  }
);

export default api;
