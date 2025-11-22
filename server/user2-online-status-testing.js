import { io } from "socket.io-client";

const socket = io("http://localhost:5000", {
  auth: { token: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjY4Zjc3YTZhNzdjMTEzYzQ1MGRmYTlkYiIsImlhdCI6MTc2MTMxMjAxNSwiZXhwIjoxNzYxOTE2ODE1fQ.YkzAK6gx9MBffWIkZIbWhjV3RtF3QEuqJlDcoheYbbc" } // replace with actual token
});

socket.on("connect", () => {
  console.log("User2 connected:", socket.id);
});

socket.on("update_user_status", ({ userId, onlineStatus }) => {
  console.log("User2 sees update:", userId, onlineStatus ? "online" : "offline");
});

socket.on("disconnect", () => {
  console.log("User2 disconnected");
});
