// controllers/user/getMeController.js
import { z } from "zod";
import User from "../../models/User.js";

const getMeSchema = z.object({
  userId: z.string().min(1, "User ID is required"),
});

export const getMe = async (req, res) => {
  // ✅ Validate input
  const validation = getMeSchema.safeParse({ userId: req.userId });
  if (!validation.success) {
    return res
      .status(400)
      .json({ message: validation.error.errors[0].message });
  }

  try {
    const user = await User.findById(req.userId).select("-passwordHash");

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    res.status(200).json({
      success: true,
      data: user,
      message: "User fetched successfully",
    });
  } catch (err) {
    console.error("Error fetching user profile:", err);
    res.status(500).json({ message: "Server error" });
  }
};
