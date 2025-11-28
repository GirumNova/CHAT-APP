import User from "../../../models/User.js";
import cloudinary from "../../../config/cloudinary.js";
import { Readable } from "stream";

export const uploadAvatar = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: "No file uploaded" });
    }

    const user = await User.findById(req.userId);
    if (!user) return res.status(404).json({ message: "User not found" });

    // Convert buffer to stream for Cloudinary
    const stream = Readable.from(req.file.buffer);
    stream.path = req.file.originalname;

    // Upload to Cloudinary
    const uploadResult = await new Promise((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          folder: "avatars",
          resource_type: "image",
        },
        (error, result) => {
          if (error) reject(error);
          else resolve(result);
        }
      );
      stream.pipe(uploadStream);
    });

    // Set all existing avatars to not current
    user.profile.avatars.forEach((a) => (a.isCurrent = false));

    // Add new avatar to array
    const newAvatar = {
      url: uploadResult.secure_url,
      publicId: uploadResult.public_id, // Store public ID for future reference (new changed)
      isCurrent: true,
      uploadedAt: new Date(),
    };
    user.profile.avatars.push(newAvatar);
    user.profile.avatarCount = user.profile.avatars.length;

    await user.save();

    res.status(201).json({
      message: "Avatar uploaded successfully",
      avatar: newAvatar,
    });
  } catch (err) {
    console.error("Error uploading avatar:", err);
    res.status(500).json({ message: "Server error while uploading avatar" });
  }
};
