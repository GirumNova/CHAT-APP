import User from "../../../models/User.js";

export const getAvatars = async (req, res) => {
  try {
    const user = await User.findById(req.userId).select("profile.avatars");
    if (!user) return res.status(404).json({ message: "User not found" });

    res.json({
      avatars: user.profile.avatars.sort(
        (a, b) => b.uploadedAt - a.uploadedAt
      ), // newest first
    });
  } catch (err) {
    console.error("Error fetching avatars:", err);
    res.status(500).json({ message: "Server error" });
  }
};
