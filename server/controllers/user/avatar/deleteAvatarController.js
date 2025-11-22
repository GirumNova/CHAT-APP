import User from "../../../models/User.js";
import cloudinary from "../../../config/cloudinary.js";

export const deleteAvatar = async (req, res) => {
  try {
    const { avatarId } = req.params;
    if (!avatarId) return res.status(400).json({ message: "Avatar ID required" });

    const user = await User.findById(req.userId);
    if (!user) return res.status(404).json({ message: "User not found" });

    // Find the avatar to delete
    const avatarToDelete = user.profile.avatars.id(avatarId);
    if (!avatarToDelete) {
      return res.status(404).json({ message: "Avatar not found" });
    }

    // Don't allow deleting if it's the only avatar
    if (user.profile.avatars.length === 1) {
      return res.status(400).json({ message: "Cannot delete the only avatar" });
    }

    // Extract public_id from Cloudinary URL for deletion
    const url = avatarToDelete.url;
    const publicIdMatch = url.match(/\/(?:v\d+\/)?([^\/]+)\.[^.]+$/);
    if (publicIdMatch) {
      const publicId = `avatars/${publicIdMatch[1]}`;
      try {
        await cloudinary.uploader.destroy(publicId);
      } catch (cloudinaryErr) {
        console.error("Error deleting from Cloudinary:", cloudinaryErr);
        // Continue with database deletion even if Cloudinary deletion fails
      }
    }

    const wasCurrent = avatarToDelete.isCurrent;

    // Remove avatar from array
    user.profile.avatars.id(avatarId).deleteOne();
    user.profile.avatarCount = user.profile.avatars.length;

    // If deleted avatar was current, set the first remaining avatar as current
    if (wasCurrent && user.profile.avatars.length > 0) {
      user.profile.avatars[0].isCurrent = true;
    }

    await user.save();

    res.json({
      message: "Avatar deleted successfully",
      avatarCount: user.profile.avatarCount,
    });
  } catch (err) {
    console.error("Error deleting avatar:", err);
    res.status(500).json({ message: "Server error while deleting avatar" });
  }
};
