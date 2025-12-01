// server/controllers/userController.js
import User from "../models/User.js";

/**
 * @desc    Get current user profile
 * @route   GET /api/users/me
 * @access  Private
 */
export const getMe = async (req, res) => {
  try {
    const user = await User.findById(req.userId).select("-passwordHash");
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    res.json(user);
  } catch (err) {
    console.error("Error fetching user:", err);
    res.status(500).json({ message: "Server error" });
  }
};

/**
 * @desc    Update display name
 * @route   PUT /api/users/me/name
 * @access  Private
 */
export const updateName = async (req, res) => {
  try {
    const { name } = req.body;
    if (!name || typeof name !== "string" || name.trim().length === 0) {
      return res.status(400).json({ message: "Name is required" });
    }

    const user = await User.findByIdAndUpdate(
      req.userId,
      { name: name.trim() },
      { new: true, runValidators: true }
    ).select("-passwordHash");

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    res.json(user);
  } catch (err) {
    console.error("Error updating name:", err);
    res.status(500).json({ message: "Server error" });
  }
};

/**
 * @desc    Update bio
 * @route   PUT /api/users/me/bio
 * @access  Private
 */
export const updateBio = async (req, res) => {
  try {
    const { bio } = req.body;
    if (typeof bio !== "string") {
      return res.status(400).json({ message: "Bio must be a string" });
    }

    // Allow empty bio, but limit length if provided
    if (bio.length > 300) {
      return res.status(400).json({ message: "Bio must be 300 characters or less" });
    }

    const user = await User.findByIdAndUpdate(
      req.userId,
      { "profile.bio": bio.trim() },
      { new: true, runValidators: true }
    ).select("-passwordHash");

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    res.json(user);
  } catch (err) {
    console.error("Error updating bio:", err);
    res.status(500).json({ message: "Server error" });
  }
};

/**
 * @desc    Update username (validate uniqueness)
 * @route   PUT /api/users/me/username
 * @access  Private
 */
export const updateUsername = async (req, res) => {
  try {
    const { username } = req.body;
    if (!username || typeof username !== "string") {
      return res.status(400).json({ message: "Username is required" });
    }

    const trimmed = username.trim();

    // Validate username format: must start with @, followed by 2-19 letters/numbers
    const usernameRegex = /^@[A-Za-z0-9]{2,19}$/;
    if (!usernameRegex.test(trimmed)) {
      return res.status(400).json({
        message: "Username must start with @ and can contain only letters and numbers. Example: @Ayaya12",
      });
    }

    // Check if username is already taken
    const existingUser = await User.findOne({
      username: { $regex: new RegExp(`^${trimmed}$`, "i") },
      _id: { $ne: req.userId },
    });

    if (existingUser) {
      return res.status(400).json({ message: "Username already taken" });
    }

    const user = await User.findByIdAndUpdate(
      req.userId,
      { username: trimmed },
      { new: true, runValidators: true }
    ).select("-passwordHash");

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    res.json(user);
  } catch (err) {
    console.error("Error updating username:", err);
    res.status(500).json({ message: "Server error" });
  }
};

/**
 * @desc    Search users by username
 * @route   GET /api/users/search
 * @access  Private
 */
export const searchUsers = async (req, res) => {
  try {
    const { username } = req.query;
    if (!username || username.trim().length === 0) {
      return res.status(400).json({ message: "Username query is required" });
    }

    // Get current user to check friends and blocked users
    const currentUser = await User.findById(req.userId);
    if (!currentUser) {
      return res.status(404).json({ message: "Current user not found" });
    }

    // Search users excluding self, blocked users, and users who blocked current user
    const users = await User.find({
      username: { $regex: username.trim(), $options: "i" },
      _id: { 
        $ne: req.userId, // exclude self
        $nin: [...currentUser.blocked, ...currentUser.friends.map(f => f.toString())], // exclude blocked users
      },
    }).select("name username profile.avatars onlineStatus friends");

    // Filter out users who have blocked the current user
    const filteredUsers = users.filter(user => 
      !user.blocked.some(blockedId => blockedId.toString() === req.userId)
    );

    // Map results to include current avatar and friend status
    const result = filteredUsers.map((u) => {
      const currentAvatar = u.profile.avatars.find(a => a.isCurrent);
      return {
        _id: u._id,
        name: u.name,
        username: u.username,
        avatar: currentAvatar?.url || "",
        onlineStatus: u.onlineStatus,
        isFriend: currentUser.friends.some(f => f.toString() === u._id.toString()),
      };
    });

    res.json(result);
  } catch (err) {
    console.error("Error searching users:", err);
    res.status(500).json({ message: "Server error" });
  }
};
