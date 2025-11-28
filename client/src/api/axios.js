// client/src/api/axios.js
import axios from "axios";

const api = axios.create({
  baseURL: "http://localhost:4000/api", // your backend base URL
  withCredentials: true, // set true if using cookies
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
  // ✅ Add the functions we need
  export const fetchMe = (userId) =>
    api.get(`/users/me`, { headers: { "x-user-id": userId } })
      .then(res => res.data);

  export const fetchFriends = (userId) =>
    api.get(`/friends`, { headers: { "x-user-id": userId } })
      .then(res => res.data);
export default api;
