import express from "express";
import http from "http";
import dotenv from "dotenv";
import cors from "cors";
import path from "path";
import cookieParser from "cookie-parser"; // ✅ new
import connectDB from "./config/db.js";
import authRoutes from "./routes/auth.js";
import userRoutes from "./routes/user.js";
import messageRoutes from "./routes/message.js";
import avatarRoutes from "./routes/avatarRoutes.js";
import { initializeSocket } from "./socket/index.js";

dotenv.config();
const app = express();
const server = http.createServer(app);

// ✅ CORS configuration for cookies
app.use(cors({
  origin: "http://localhost:5173", // your React Vite frontend
  credentials: true,              // important for sending cookies
}));

app.use(express.json());
app.use(cookieParser()); // ✅ parse cookies

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/uploads", express.static(path.join(path.resolve(), "uploads")));
app.use("/api/messages", messageRoutes);
app.use("/api/avatars", avatarRoutes);

app.get("/", (req, res) => res.send("Backend running..."));

// Connect DB
connectDB();

// Initialize Socket.IO
initializeSocket(server);

const PORT = process.env.PORT || 4000;
server.listen(PORT, () => console.log(`Server running on port ${PORT}`));
