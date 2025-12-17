// controllers/user/getMeController.js
import { z } from "zod";
import User from "../../models/User.js";

/**
 * Zod schema for validating the request
 * Currently only userId from req.userId (set by auth middleware)
 */
const getMeSchema = z.object({
  userId: z.string().min(1, "User ID is required"),
});

/**
 * @desc    Fetch the current authenticated user's profile
 * @route   GET /api/users/me
 * @access  Private
 */
export const getMe = async (req, res) => {
  try {
    // 1️⃣ Validate input
    const validation = getMeSchema.safeParse({ userId: req.userId });
    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: validation.error.errors[0].message,
      });
    }

    const userId = req.userId;

    // 2️⃣ Fetch user from DB
    const user = await User.findById(userId)
      .select("-passwordHash")
      .populate({
        path: "friends",
        select: "name username profile.avatars onlineStatus lastSeen",
      });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    // 3️⃣ Prepare user response data
    const userResponse = {
      _id: user._id,
      name: user.name,
      username: user.username,
      email: user.email,
      bio: user.profile?.bio || "",
      avatar: user.profile?.avatars?.find(a => a.isCurrent)?.url || "",
      onlineStatus: user.onlineStatus,
      lastSeen: user.lastSeen,
      friends: user.friends.map(friend => ({
        _id: friend._id,
        name: friend.name,
        username: friend.username,
        avatar: friend.profile?.avatars?.find(a => a.isCurrent)?.url || "",
        onlineStatus: friend.onlineStatus,
        lastSeen: friend.lastSeen,
      })),
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };

    // 4️⃣ Return response
    return res.status(200).json({
      success: true,
      data: userResponse,
      message: "User fetched successfully",
    });
  } catch (err) {
    // 🔴 Error logging (could integrate with a logging service like Winston or Sentry)
    console.error("Error fetching user profile:", err);

    // 5️⃣ Return generic error to client
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};
