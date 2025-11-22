import User from "../../models/User.js";

export const searchUsers = async (req, res) => {
  try {
    const { username } = req.query;
    if (!username) return res.status(400).json({ message: "Username required" });

    const currentUser = await User.findById(req.userId);

    const users = await User.find({
      username: { $regex: username, $options: "i" },
      _id: { $ne: req.userId }, // exclude self
    }).select("name username profile.avatars onlineStatus");

    // Map results to include `isFriend` flag
    const result = users.map((u) => ({
      _id: u._id,
      name: u.name,
      username: u.username,
      avatar: u.profile.avatars.find(a => a.isCurrent)?.url || "",
      onlineStatus: u.onlineStatus,
      isFriend: currentUser.friends.includes(u._id),
    }));

    res.json(result);
  } catch (err) {
    console.error("Error searching users:", err);
    res.status(500).json({ message: "Server error" });
  }
};
