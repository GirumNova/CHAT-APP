// server/controllers/user/updateNameController.js

import User from "../../models/User.js";

/**
 * @desc    Update logged-in user's name or username
 * @route   PUT /api/user/update-name
 * @access  Private (requires valid auth)
 */
export const updateName = async (req, res) => {
  try {
    // Auth middleware should attach userId to req
    if (!req.userId) return res.status(401).json({ message: "Unauthorized" });

    const { name, username } = req.body;

    // Validate input
    if (!name && !username) {
      return res.status(400).json({ message: "Please provide a name or username to update" });
    }

    // Prevent username conflicts
    if (username) {
      const existingUser = await User.findOne({ username });
      if (existingUser && existingUser._id.toString() !== req.userId) {
        return res.status(409).json({ message: "Username already taken" });
      }
    }

    // Update user document
    const updatedUser = await User.findByIdAndUpdate(
      req.userId,
      { ...(name && { name }), ...(username && { username }) },
      { new: true, runValidators: true, select: "-passwordHash" }
    );

    if (!updatedUser) return res.status(404).json({ message: "User not found" });

    res.status(200).json({
      message: "Profile updated successfully",
      user: updatedUser,
    });
  } catch (err) {
    console.error("Error updating user profile:", err);
    res.status(500).json({ message: "Server error while updating profile" });
  }
};
