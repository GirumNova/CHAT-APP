// server/controllers/search/unifiedSearchController.js
import User from "../../models/User.js";
import Group from "../../models/Group.js"; // assume you have a Group model
import { z } from "zod";

/**
 * Schema validation for query params
 */
const searchSchema = z.object({
  query: z.string().min(1, "Search query is required"),
  limit: z.string().optional(),
  page: z.string().optional(),
});

/**
 * @desc    Unified search for users and groups
 * @route   GET /api/search
 * @access  Private
 */
export const unifiedSearch = async (req, res) => {
  try {
    // ✅ Validate query
    const { success, data, error } = searchSchema.safeParse(req.query);
    if (!success) {
      return res.status(400).json({ message: error.errors[0].message });
    }

    const { query, limit = "20", page = "1" } = data;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    // 1️⃣ Get current user to check friends & blocked users
    const currentUser = await User.findById(req.userId)
      .select("friends blocked")
      .lean();
    if (!currentUser) {
      return res.status(404).json({ message: "Current user not found" });
    }

    const excludedUserIds = [
      currentUser._id.toString(),
      ...currentUser.blocked.map((id) => id.toString()),
    ];

    // 2️⃣ Search users (friends & non-friends)
    const users = await User.find({
      $or: [
        { username: { $regex: query, $options: "i" } },
        { name: { $regex: query, $options: "i" } },
      ],
      _id: { $nin: excludedUserIds },
    })
      .select("name username profile.avatars onlineStatus friends blocked")
      .skip(skip)
      .limit(parseInt(limit))
      .lean();

    const filteredUsers = users.filter(
      (user) =>
        !user.blocked.some((blockedId) => blockedId.toString() === req.userId)
    );

    const mappedUsers = filteredUsers.map((u) => {
      const currentAvatar = u.profile?.avatars?.find((a) => a.isCurrent);
      return {
        type: "user",
        _id: u._id,
        name: u.name,
        username: u.username,
        avatar: currentAvatar?.url || "",
        onlineStatus: u.onlineStatus,
        isFriend: currentUser.friends.some(
          (f) => f.toString() === u._id.toString()
        ),
      };
    });

    // 3️⃣ Search groups by name or link
    const groups = await Group.find({
      $or: [
        { name: { $regex: query, $options: "i" } },
        { link: { $regex: query, $options: "i" } },
      ],
    })
      .select("name link members avatars")
      .skip(skip)
      .limit(parseInt(limit))
      .lean();

    const mappedGroups = groups.map((g) => {
      const currentAvatar = g.avatars?.find((a) => a.isCurrent);
      return {
        type: "group",
        _id: g._id,
        name: g.name,
        link: g.link,
        membersCount: g.members.length,
        avatar: currentAvatar?.url || "",
      };
    });

    // 4️⃣ Merge results
    const results = [...mappedUsers, ...mappedGroups];

    res.status(200).json({
      success: true,
      data: results,
      meta: { page: parseInt(page), limit: parseInt(limit) },
    });
  } catch (err) {
    console.error("Unified search error:", err);
    res.status(500).json({ message: "Server error" });
  }
};
