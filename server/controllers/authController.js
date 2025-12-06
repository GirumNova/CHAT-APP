// authController.js
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import User from "../models/User.js";
import { verifyJWT } from "../middleware/verifyToken.js";
import { sendPasswordResetEmail } from "../utitls/email.js";

export const signup = async (req, res) => {
  try {
    const { name, username, email, password } = req.body;

    // Validate required fields
    if (!name || !username || !email || !password) {
      return res.status(400).json({ message: "All fields are required" });
    }

    // Validate username format: must start with @, followed by 2-19 letters/numbers
    const usernameRegex = /^@[A-Za-z0-9]{2,19}$/;
    const trimmedUsername = username.trim();
    if (!usernameRegex.test(trimmedUsername)) {
      return res.status(400).json({ 
        message: "Username must start with @ and can contain only letters and numbers. Example: @Ayaya12" 
      });
    }

    // Check if user already exists (use trimmed username for comparison)
    const existingUser = await User.findOne({
      $or: [{ username: { $regex: new RegExp(`^${trimmedUsername}$`, "i") } }, { email }],
    });
    if (existingUser) {
      return res.status(400).json({ message: "Username or email already exists" });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    // Create new user (use trimmed username)
    const newUser = new User({ name, username: trimmedUsername, email, passwordHash });
    await newUser.save();

    // Generate JWT token
    const token = jwt.sign({ id: newUser._id }, process.env.JWT_SECRET, {
      expiresIn: "7d",
    });

    // Send JWT as HTTP-only cookie
    res.cookie("token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    });

    res.status(201).json({
      user: { id: newUser._id, name, username: trimmedUsername, email },
      token
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
};

export const login = async (req, res) => {
  try {
    const { loginId, password } = req.body;

    if (!loginId || !password) {
      return res.status(400).json({ message: "Login ID and password are required" });
    }

    // Find user by username or email
    const user = await User.findOne({
      $or: [{ username: loginId }, { email: loginId }],
    });

    if (!user) return res.status(400).json({ message: "User not found" });

    // Verify password
    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) return res.status(400).json({ message: "Invalid credentials" });

    // Generate JWT token
    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, {
      expiresIn: "7d",
    });

    // HTTP-only cookie
    res.cookie("token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    res.status(200).json({
      user: { id: user._id, name: user.name, username: user.username, email: user.email },
      token
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
};

export const logout = (req, res) => {
  res.clearCookie("token");
  res.json({ message: "Logged out successfully" });
};

// Get token for Socket.IO connection
export const getToken = (req, res) => {
  try {
    const token = req.cookies.token;
    if (!token) {
      return res.status(401).json({ token: null, message: "No token found" });
    }

    // Verify token validity
    const result = verifyJWT(token);
    
    if (!result.success) {
      return res.status(401).json({ message: "Invalid or expired token" });
    }

    // Token is valid, return it for Socket.IO handshake
    res.json({ token });
  } catch (error) {
    console.error("Error getting token:", error);
    res.status(500).json({ message: "Server error" });
  }
};


// Forgot Password - Generate reset token
export const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ message: "Email is required" });

    const user = await User.findOne({ email });

    // Always return success message to prevent email enumeration
    if (!user) {
      return res.status(200).json({ 
        message: "If an account exists with this email, a password reset link has been sent."
      });
    }

    // Validate required environment variables
    if (!process.env.JWT_RESET_SECRET) {
      console.error("JWT_RESET_SECRET is not set in environment variables");
      return res.status(500).json({ message: "Server configuration error" });
    }

    // Generate JWT reset token
    const resetToken = jwt.sign(
      { id: user._id },
      process.env.JWT_RESET_SECRET,
      { expiresIn: "1h" }
    );

    // Store token in database with expiry (for invalidation after use)
    user.resetToken = resetToken;
    user.resetTokenExpiry = new Date(Date.now() + 3600000); // 1 hour from now
    await user.save();

    // Get frontend URL with fallback
    const frontendUrl = process.env.FRONTEND_URL || "http://localhost:5173";
    const resetLink = `${frontendUrl}/reset-password?token=${resetToken}`;

    // Send email with proper error handling
    try {
      await sendPasswordResetEmail(user.email, resetLink);
    } catch (emailError) {
      console.error("Email sending error:", emailError);
      // Clear the reset token if email fails
      user.resetToken = undefined;
      user.resetTokenExpiry = undefined;
      await user.save();
      
      // Still return success to prevent email enumeration
      // But log the error for monitoring
      return res.status(200).json({
        message: "If an account exists with this email, a password reset link has been sent."
      });
    }

    res.status(200).json({
      message: "If an account exists with this email, a password reset link has been sent."
    });
  } catch (error) {
    console.error("Forgot password error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

// Reset Password - Use reset token to change password
export const resetPassword = async (req, res) => {
  try {
    const { token, newPassword } = req.body;

    if (!token || !newPassword) {
      return res.status(400).json({ message: "Token and new password are required" });
    }

    // Enhanced password validation
    if (newPassword.length < 8) {
      return res.status(400).json({ 
        message: "Password must be at least 8 characters long" 
      });
    }

    // Validate required environment variables
    if (!process.env.JWT_RESET_SECRET) {
      console.error("JWT_RESET_SECRET is not set in environment variables");
      return res.status(500).json({ message: "Server configuration error" });
    }

    // Verify JWT token
    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_RESET_SECRET);
    } catch (jwtError) {
      return res.status(400).json({ message: "Invalid or expired reset token" });
    }

    // Find user and verify token exists in database and hasn't expired
    const user = await User.findOne({
      _id: decoded.id,
      resetToken: token,
      resetTokenExpiry: { $gt: new Date() } // Token not expired
    });

    if (!user) {
      return res.status(400).json({ message: "Invalid or expired reset token" });
    }

    // Hash new password
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(newPassword, salt);

    // Update password and INVALIDATE token (prevent reuse)
    user.passwordHash = passwordHash;
    user.resetToken = undefined; // Clear token to prevent reuse
    user.resetTokenExpiry = undefined; // Clear expiry
    await user.save();

    res.status(200).json({ message: "Password reset successfully" });
  } catch (error) {
    console.error("Reset password error:", error);
    res.status(400).json({ message: "Invalid or expired reset token" });
  }
};