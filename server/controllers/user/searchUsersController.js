// server/controllers/user/searchUsersController.js
import User from "../../models/User.js";

/**
 * @desc    Search users by username (exclude self, blocked users, and users who blocked current user)
 * @route   GET /api/users/search
 * @access  Private
 */
export const searchUsers = async (req, res) => {
  try {
    const { username } = req.query;
    if (!username || username.trim().length === 0) {
      return res.status(400).json({ message: "Username query is required" });
    }

    // Get current user to check friends and blocked users
    const currentUser = await User.findById(req.userId);
    if (!currentUser) {
      return res.status(404).json({ message: "Current user not found" });
    }

    // Build exclusion list: self + blocked users
    const excludedIds = [
      req.userId,
      ...currentUser.blocked.map(id => id.toString()),
    ];

    // Search users excluding self and blocked users
    const users = await User.find({
      username: { $regex: username.trim(), $options: "i" },
      _id: { $nin: excludedIds },
    }).select("name username profile.avatars onlineStatus friends blocked");

    // Filter out users who have blocked the current user
    const filteredUsers = users.filter(user => 
      !user.blocked.some(blockedId => blockedId.toString() === req.userId.toString())
    );

    // Map results to include current avatar and friend status
    const result = filteredUsers.map((u) => {
      const currentAvatar = u.profile.avatars.find(a => a.isCurrent);
      return {
        _id: u._id,
        name: u.name,
        username: u.username,
        avatar: currentAvatar?.url || "",
        onlineStatus: u.onlineStatus,
        isFriend: currentUser.friends.some(f => f.toString() === u._id.toString()),
      };
    });

    res.json(result);
  } catch (err) {
    console.error("Error searching users:", err);
    res.status(500).json({ message: "Server error" });
  }
};
