// server/controllers/user/avatar/deleteAvatarController.js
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

    // Get publicId from stored field (preferred) or extract from URL
    let publicId = avatarToDelete.publicId;
    
    // Fallback: extract from URL if publicId not stored
    if (!publicId && avatarToDelete.url) {
      try {
        const urlObj = new URL(avatarToDelete.url);
        const parts = urlObj.pathname.split("/");
        // Extract public_id from Cloudinary URL format
        const folderIndex = parts.indexOf("avatars");
        if (folderIndex !== -1 && parts.length > folderIndex + 1) {
          publicId = parts.slice(folderIndex, -1).join("/"); // Get path without extension
        }
      } catch (err) {
        console.warn("Could not parse Cloudinary public ID from URL", err);
      }
    }

    // Attempt Cloudinary deletion if publicId is available
    if (publicId) {
      try {
        const result = await cloudinary.uploader.destroy(publicId);
        if (result.result !== "ok" && result.result !== "not found") {
          console.warn("Cloudinary deletion returned unexpected result:", result);
        }
      } catch (cloudinaryErr) {
        console.error("Error deleting from Cloudinary:", cloudinaryErr);
        // Continue with database deletion even if Cloudinary deletion fails
      }
    }

    const wasCurrent = avatarToDelete.isCurrent;

    // Remove avatar from array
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
      data: { 
        avatarCount: user.profile.avatarCount, 
        currentAvatar: user.profile.avatars.find(a => a.isCurrent) || null 
      },
    });
  } catch (err) {
    console.error("Server error while deleting avatar:", err);
    res.status(500).json({ success: false, message: "Server error while deleting avatar" });
  }
};
