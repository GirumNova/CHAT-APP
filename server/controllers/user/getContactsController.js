// server/controllers/user/getContactsController.js
import User from "../../models/User.js";

/**
 * @desc    Get user's contacts (friends list)
 * @route   GET /api/users/contacts
 * @access  Private
 */
export const getContacts = async (req, res) => {
  try {
    const currentUserId = req.userId;

    // Get current user with friends populated
    const currentUser = await User.findById(currentUserId)
      .populate({
        path: "friends",
        select: "name username email profile.avatars onlineStatus lastSeen profile.bio",
      })
      .select("friends");

    if (!currentUser) {
      return res.status(404).json({ message: "User not found" });
    }

    // Map friends to include current avatar
    const contacts = currentUser.friends.map((friend) => {
      const currentAvatar = friend.profile?.avatars?.find((a) => a.isCurrent);
      return {
        _id: friend._id,
        name: friend.name,
        username: friend.username,
        email: friend.email,
        avatar: currentAvatar?.url || "",
        onlineStatus: friend.onlineStatus || false,
        lastSeen: friend.lastSeen,
        bio: friend.profile?.bio || "",
      };
    });

    // Sort contacts: online first, then by name
    contacts.sort((a, b) => {
      if (a.onlineStatus && !b.onlineStatus) return -1;
      if (!a.onlineStatus && b.onlineStatus) return 1;
      return (a.name || a.username).localeCompare(b.name || b.username);
    });

    res.json({ contacts });
  } catch (err) {
    console.error("Error fetching contacts:", err);
    res.status(500).json({ message: "Server error" });
  }
};

