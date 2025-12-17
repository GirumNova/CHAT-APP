import express from "express";
import http from "http";
import cors from "cors";
import path from "path";
import cookieParser from "cookie-parser";
import connectDB from "./config/db.js";
import authRoutes from "./routes/auth.js";
import userRoutes from "./routes/user.js";
import messageRoutes from "./routes/message.js";
import avatarRoutes from "./routes/avatarRoutes.js";
import { initializeSocket } from "./socket/index.js";
import "./utitls/email.js";
import dotenv from "dotenv";
dotenv.config();

import helmet from "helmet";
import morgan from "morgan";
import rateLimit from "express-rate-limit";
import { errorHandler } from "./middleware/errorHandler.js";

const app = express();
const server = http.createServer(app);

// Security Headers
app.use(helmet());

// Logging
app.use(morgan("dev"));

const allowedOrigins = process.env.CLIENT_URL
  ? process.env.CLIENT_URL.split(",").map(url => url.trim())
  : ["http://localhost:5173", "http://127.0.0.1:5173", "http://10.88.66.16:5173"];

// Rate Limiter regarding HTTP requests
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // Limit each IP to 100 requests per 15 mins
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many requests, please try again later." }
});
app.use("/api", limiter);

app.use(express.json());
app.use(cookieParser());

// ✅ Place CORS middleware here
app.use(cors({
  origin: allowedOrigins,
  credentials: true,               // required to send cookies
  allowedHeaders: ["Content-Type", "Authorization"],
  exposedHeaders: ["set-cookie"],  // allow client to read set-cookie
}));

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/uploads", express.static(path.join(path.resolve(), "uploads")));
app.use("/api/messages", messageRoutes);
app.use("/api/avatars", avatarRoutes);

// Global Error Handler (Must be last)
app.use(errorHandler);

app.get("/", (req, res) => res.send("Backend running..."));

// Connect DB
connectDB();

// Initialize Socket.IO
initializeSocket(server);

const PORT = process.env.PORT || 4000;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`CORS enabled for: ${allowedOrigins.join(", ")}`);
});
