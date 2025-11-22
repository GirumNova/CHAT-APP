import { io } from "socket.io-client";

// === REPLACE THESE TOKENS WITH REAL JWT TOKENS ===
const user1Token = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjY4ZjdkNjliOTU3ZGZjZDQyZjU4ZmFkMSIsImlhdCI6MTc2MTA3Mjc5NSwiZXhwIjoxNzYxNjc3NTk1fQ.qyBmrWJjRm2eEy-KrQlUvD5ntAiR9ZErOvRkh9wEXH8";
const user2Token = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjY4Zjc3YTZhNzdjMTEzYzQ1MGRmYTlkYiIsImlhdCI6MTc2MTA3MjgyNywiZXhwIjoxNzYxNjc3NjI3fQ.c4A2kvwiNA4W3Y6qJPOC-T9SR54Rn1VcuKv58yH0yq4";

// === REPLACE THESE IDS WITH REAL USER IDs FROM YOUR DATABASE ===
const user1Id = "68f7d69b957dfcd42f58fad1";
const user2Id = "68f77a6a77c113c450dfa9db";

// Connect both users
const user1 = io("http://localhost:5000", {
  auth: { token: user1Token },
});

const user2 = io("http://localhost:5000", {
  auth: { token: user2Token },
});

// === USER 1 ===
user1.on("connect", () => {
  console.log("🟢 User1 connected");

  // Send a message to User 2
  setTimeout(() => {
    console.log("📤 User1 sending message...");
    user1.emit("send_message", {
      toUserId: user2Id,
      content: "hi endet neh ahun keyrewalew👋",
    });
  }, 2000);
});

user1.on("message_sent", (msg) => {
  console.log("✅ User1 sent:", msg);
});

user1.on("receive_message", (msg) => {
  console.log("📩 User1 received:", msg);
});

// === USER 2 ===
user2.on("connect", () => {
  console.log("🟢 User2 connected");
});

user2.on("receive_message", (msg) => {
  console.log("📥 User2 received message:", msg);
});

user2.on("message_sent", (msg) => {
  console.log("✅ User2 sent:", msg);
});
