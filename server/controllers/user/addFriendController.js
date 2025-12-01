// server/controllers/user/addFriendController.js
import User from "../../models/User.js";

/**
 * @desc    Add a friend (bidirectional)
 * @route   POST /api/users/friends/:userId
 * @access  Private
 */
export const addFriend = async (req, res) => {
  try {
    const { userId } = req.params; // the user to add as friend
    const currentUserId = req.userId;

    // Validate target user exists
    const targetUser = await User.findById(userId);
    if (!targetUser) {
      return res.status(404).json({ message: "User not found" });
    }

    // Prevent adding self as friend
    if (userId === currentUserId.toString()) {
      return res.status(400).json({ message: "Cannot add yourself as a friend" });
    }

    // Get current user
    const currentUser = await User.findById(currentUserId);
    if (!currentUser) {
      return res.status(404).json({ message: "Current user not found" });
    }

    // Check if already friends
    const isAlreadyFriend = currentUser.friends.some(
      friendId => friendId.toString() === userId
    );
    if (isAlreadyFriend) {
      return res.status(400).json({ message: "Already friends" });
    }

    // Check if target user has blocked current user
    const isBlocked = targetUser.blocked.some(
      blockedId => blockedId.toString() === currentUserId.toString()
    );
    if (isBlocked) {
      return res.status(403).json({ message: "Cannot add this user as friend" });
    }

    // Bidirectional friend addition: add to both users' friend lists
    // Use Promise.all for parallel execution
    await Promise.all([
      // Add target user to current user's friends
      User.findByIdAndUpdate(
        currentUserId,
        { $addToSet: { friends: userId } }, // $addToSet prevents duplicates
        { new: true }
      ),
      // Add current user to target user's friends
      User.findByIdAndUpdate(
        userId,
        { $addToSet: { friends: currentUserId } },
        { new: true }
      ),
    ]);

    res.json({ 
      message: "Friend added successfully",
      friend: {
        _id: targetUser._id,
        name: targetUser.name,
        username: targetUser.username,
      },
    });
  } catch (err) {
    console.error("Error adding friend:", err);
    res.status(500).json({ message: "Server error" });
  }
};
