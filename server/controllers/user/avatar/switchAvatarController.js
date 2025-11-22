import User from "../../../models/User.js";

export const switchAvatar = async (req, res) => {
  try {
    const { avatarId } = req.body; // ID of avatar in the array
    if (!avatarId) return res.status(400).json({ message: "Avatar ID required" });

    const user = await User.findById(req.userId);
    if (!user) return res.status(404).json({ message: "User not found" });

    // find the avatar to switch to
    const targetAvatar = user.profile.avatars.id(avatarId);
    if (!targetAvatar) return res.status(404).json({ message: "Avatar not found" });

    // set all to false, then set target to true
    user.profile.avatars.forEach((a) => (a.isCurrent = false));
    targetAvatar.isCurrent = true;
    await user.save();

    res.json({
      message: "Avatar updated successfully",
      currentAvatar: targetAvatar,
    });
  } catch (err) {
    console.error("Error switching avatar:", err);
    res.status(500).json({ message: "Server error" });
  }
};
