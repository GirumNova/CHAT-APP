// controllers/user/getContactsController.js
import User from "../../models/User.js";

/**
 * @desc    Get user's contacts (friends list)
 * @route   GET /api/users/contacts
 * @access  Private
 */
export const getContacts = async (req, res) => {
  try {
    const currentUserId = req.userId;
    if (!currentUserId) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    // Fetch current user with friends populated
    const currentUser = await User.findById(currentUserId)
      .populate({
        path: "friends",
        select: "name username email profile.avatars onlineStatus lastSeen profile.bio",
      })
      .select("friends");

    if (!currentUser) {
      return res.status(404).json({ message: "User not found" });
    }

    // Transform friends to a standardized contact format with Conversation data
    const contacts = await Promise.all((currentUser.friends || []).map(async (friend) => {
      const currentAvatar = friend.profile?.avatars?.find(a => a.isCurrent);

      // Find conversation between me and friend
      // We assume one conversation per pair
      const conversation = await import("../../models/Conversation.js").then(({ default: Conversation }) =>
        Conversation.findOne({
          members: { $all: [currentUserId, friend._id] }
        }).select("lastMessage lastMessageTime _id")
      );

      return {
        _id: friend._id,
        name: friend.name,
        username: friend.username,
        email: friend.email,
        avatar: currentAvatar?.url || "",
        onlineStatus: friend.onlineStatus || false,
        lastSeen: friend.lastSeen,
        bio: friend.profile?.bio || "",
        isFriend: true,
        // Merged Conversation Data
        conversationId: conversation?._id || null,
        lastMessage: conversation?.lastMessage || "",
        lastMessageTime: conversation?.lastMessageTime || null,
      };
    }));

    // Sort contacts: Active chats first (by time), then online status, then name
    contacts.sort((a, b) => {
      const timeA = new Date(a.lastMessageTime || 0).getTime();
      const timeB = new Date(b.lastMessageTime || 0).getTime();

      if (timeA !== timeB) return timeB - timeA; // Newest message first

      if (a.onlineStatus && !b.onlineStatus) return -1;
      if (!a.onlineStatus && b.onlineStatus) return 1;

      return (a.name || a.username).localeCompare(b.name || b.username);
    });

    // Future-ready: Add pagination metadata (optional)
    const response = {
      success: true,
      data: contacts,
      meta: {
        totalContacts: contacts.length,
        onlineCount: contacts.filter(c => c.onlineStatus).length,
      },
    };

    res.status(200).json(response);

  } catch (error) {
    console.error("Error fetching contacts:", error);
    res.status(500).json({ message: "Server error while fetching contacts" });
  }
};
