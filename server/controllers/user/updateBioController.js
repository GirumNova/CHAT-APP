// server/controllers/user/updateUsernameController.js
import User from "../../models/User.js";

/**
 * @desc    Update logged-in user's bio
 * @route   PUT /api/user/update-bio
 * @access  Private (requires authentication)
 */
export const updateBio = async (req, res) => {
  try {
    // Must be authenticated
    if (!req.userId) return res.status(401).json({ message: "Unauthorized" });

    const { bio } = req.body;

    // Validate input
    if (typeof bio !== "string" || bio.trim().length === 0) {
      return res.status(400).json({ message: "Bio must be a non-empty string" });
    }

    // Optional: Limit bio length (good UX & security practice)
    if (bio.length > 300) {
      return res.status(413).json({ message: "Bio is too long (max 300 characters)" });
    }

    // Update user's bio
    const updatedUser = await User.findByIdAndUpdate(
      req.userId,
      { "profile.bio": bio.trim() },
      { new: true, runValidators: true, select: "-passwordHash" }
    );

    if (!updatedUser) return res.status(404).json({ message: "User not found" });

    res.status(200).json({
      message: "Bio updated successfully",
      user: updatedUser,
    });
  } catch (err) {
    console.error("Error updating bio:", err);
    res.status(500).json({ message: "Server error while updating bio" });
  }
};
