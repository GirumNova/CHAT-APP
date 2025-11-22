
import { io } from "socket.io-client";

const socket = io("http://localhost:5000", {
  auth: { token: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjY4Zjc3YTZhNzdjMTEzYzQ1MGRmYTlkYiIsImlhdCI6MTc2MTMxMjAxNSwiZXhwIjoxNzYxOTE2ODE1fQ.YkzAK6gx9MBffWIkZIbWhjV3RtF3QEuqJlDcoheYbbc" }
});

socket.on("connect", () => {
  console.log("User2 connected");
});

socket.on("typing_start", ({ fromUserId }) => {
  console.log(`User2 sees typing_start from ${fromUserId}`);
});

socket.on("typing_stop", ({ fromUserId }) => {
  console.log(`User2 sees typing_stop from ${fromUserId}`);
});
