import User from "../../models/User.js";

export const addFriend = async (req, res) => {
  try {
    const { userId } = req.params; // the user to add
    const currentUser = await User.findById(req.userId);
    const targetUser = await User.findById(userId);

    if (!targetUser) return res.status(404).json({ message: "User not found" });

    if (currentUser.friends.includes(targetUser._id)) {
      return res.status(400).json({ message: "Already friends" });
    }

    currentUser.friends.push(targetUser._id);
    await currentUser.save();

    res.json({ message: "User added to friends", friend: userId });
  } catch (err) {
    console.error("Error adding friend:", err);
    res.status(500).json({ message: "Server error" });
  }
};
