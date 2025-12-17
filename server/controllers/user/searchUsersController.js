// controllers/user/searchUsersController.js
import User from "../../models/User.js";
import { z } from "zod";

/**
 * Zod schema for query validation
 */
const searchUsersSchema = z.object({
  username: z.string().min(1, "Username query is required"),
});

/**
 * @desc    Search users by username or name (exclude self + blocked)
 * @route   GET /api/users/search
 * @access  Private
 */
export const searchUsers = async (req, res) => {
  try {
    // Validate query
    const validation = searchUsersSchema.safeParse(req.query);
    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: validation.error.errors[0].message,
      });
    }

    const searchQuery = validation.data.username.trim();

    // Fetch current user
    const currentUser = await User.findById(req.userId).select("friends blocked");

    if (!currentUser) {
      return res.status(404).json({
        success: false,
        message: "Current user not found",
      });
    }

    // Make sure defaults exist
    const blockedList = Array.isArray(currentUser.blocked) ? currentUser.blocked : [];
    const friendsList = Array.isArray(currentUser.friends) ? currentUser.friends : [];

    // Exclude self + blocked
    const excludedIds = [
      req.userId.toString(),
      ...blockedList.map(id => id.toString())
    ];

    // Search query
    const users = await User.find({
      $or: [
        { username: { $regex: searchQuery, $options: "i" } },
        { name: { $regex: searchQuery, $options: "i" } },
      ],
      _id: { $nin: excludedIds },
    }).select("name username profile.avatars onlineStatus friends blocked");

    // Filter users who blocked *you*
    const filteredUsers = users.filter(user =>
      !(Array.isArray(user.blocked) &&
        user.blocked.some(blockedId => blockedId.toString() === req.userId.toString()))
    );

    // Final result
    const result = filteredUsers.map(user => {
      const currentAvatar = user.profile?.avatars?.find(a => a.isCurrent);

      return {
        _id: user._id,
        name: user.name,
        username: user.username,
        avatar: currentAvatar?.url || "",
        onlineStatus: user.onlineStatus || false,
        isFriend: friendsList.some(f => f.toString() === user._id.toString()),
      };
    });

    return res.status(200).json({
      success: true,
      data: result,
      message: "Users fetched successfully",
    });

  } catch (err) {
    console.error("Error searching users:", err);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};
