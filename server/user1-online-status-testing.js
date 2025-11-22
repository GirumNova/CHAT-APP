import { io } from "socket.io-client";

const socket = io("http://localhost:5000", {
  auth: { token: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjY4ZmI3Y2VlNGM2MjQ3ZDVkOGQ0YTMzYyIsImlhdCI6MTc2MTMxMTk4MywiZXhwIjoxNzYxOTE2NzgzfQ.hfkMnR0Gb54hSl78Vh_i9jwEi-P2PGZ-eqAOLep19nQ" } // replace with actual token
});

socket.on("connect", () => {
  console.log("User1 connected:", socket.id);
});

socket.on("update_user_status", ({ userId, onlineStatus }) => {
  console.log("User1 sees update:", userId, onlineStatus ? "online" : "offline");
});

socket.on("disconnect", () => {
  console.log("User1 disconnected");
});
