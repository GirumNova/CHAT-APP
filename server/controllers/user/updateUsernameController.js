// server/controllers/user/updateUsernameController.js
import User from "../../models/User.js";

/**
 * @desc    Update logged-in user's username
 * @route   PUT /api/user/update-username
 * @access  Private (requires authentication)
 */
export const updateUsername = async (req, res) => {
  try {
    if (!req.userId) return res.status(401).json({ message: "Unauthorized" });

    const { username } = req.body;

    // 1. Input validation
    if (!username || typeof username !== "string") {
      return res.status(400).json({ message: "Username is required" });
    }

    const trimmed = username.trim();

    // 2. Enforce allowed characters and length
    const usernameRegex = /^[a-zA-Z0-9@]{3,20}$/;

    if (!usernameRegex.test(trimmed)) {
      return res.status(400).json({
        message: "Username must be 3–20 characters long and contain only letters, numbers, or @ symbol.",
      });
    }
    

    // 3. Check if username is already taken by another user
    const existingUser = await User.findOne({
      username: { $regex: new RegExp(`^${trimmed}$`, "i") }, // case-insensitive
      _id: { $ne: req.userId }, // exclude current user
    });

    if (existingUser) {
      return res.status(409).json({ message: "Username already taken" });
    }

    // 4. Update username
    const updatedUser = await User.findByIdAndUpdate(
      req.userId,
      { username: trimmed },
      { new: true, runValidators: true, select: "-passwordHash" }
    );

    if (!updatedUser) {
      return res.status(404).json({ message: "User not found" });
    }

    res.status(200).json({
      message: "Username updated successfully",
      user: updatedUser,
    });
  } catch (err) {
    console.error("Error updating username:", err);
    res.status(500).json({ message: "Server error while updating username" });
  }
};
