import User from "../../../models/User.js";
import cloudinary from "../../../config/cloudinary.js";

/**
 * DELETE /avatars/:avatarId
 * Deletes an avatar for the authenticated user
 */
export const deleteAvatar = async (req, res) => {
  try {
    const { avatarId } = req.params;

    if (!avatarId) {
      return res.status(400).json({ success: false, message: "Avatar ID required" });
    }

    const user = await User.findById(req.userId);
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    // Find the avatar to delete
    const avatarToDelete = user.profile.avatars.id(avatarId);
    if (!avatarToDelete) {
      return res.status(404).json({ success: false, message: "Avatar not found" });
    }

    // Prevent deleting the only avatar
    if (user.profile.avatars.length === 1) {
      return res.status(400).json({ success: false, message: "Cannot delete the only avatar" });
    }

    // Extract public_id for Cloudinary deletion
    let publicId = null;
    try {
      const urlObj = avatarToDelete.url.startsWith("http") ? new URL(avatarToDelete.url) : { pathname: avatarToDelete.url };
      const parts = urlObj.pathname.split("/");
      publicId = parts.slice(-2).join("/").replace(/\.[^/.]+$/, ""); // avatars/abc123
    } catch (err) {
      console.warn("Could not parse Cloudinary public ID, skipping Cloudinary deletion", err);
    }

    // Attempt Cloudinary deletion
    if (publicId) {
      try {
        const result = await cloudinary.uploader.destroy(publicId);
        if (result.result !== "ok" && result.result !== "not found") {
          console.warn("Cloudinary deletion returned unexpected result:", result);
        }
      } catch (cloudinaryErr) {
        console.error("Error deleting from Cloudinary:", cloudinaryErr);
      }
    }

    const wasCurrent = avatarToDelete.isCurrent;

    // Remove avatar from array explicitly
    user.profile.avatars = user.profile.avatars.filter(a => a._id.toString() !== avatarId);
    user.profile.avatarCount = user.profile.avatars.length;

    // If deleted avatar was current, set first remaining as current
    if (wasCurrent && user.profile.avatars.length > 0) {
      user.profile.avatars[0].isCurrent = true;
    }

    await user.save();

    res.json({
      success: true,
      message: "Avatar deleted successfully",
      data: { avatarCount: user.profile.avatarCount, currentAvatar: user.profile.avatars.find(a => a.isCurrent) || null },
    });
  } catch (err) {
    console.error("Server error while deleting avatar:", err);
    res.status(500).json({ success: false, message: "Server error while deleting avatar" });
  }
};
