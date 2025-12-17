// server/routes/user.js
import express from "express";
import verifyToken from "../middleware/verifyToken.js";
import { getMe, updateName,  updateBio,  updateUsername,} from "../controllers/userController.js";

import { addFriend } from "../controllers/user/addFriendController.js";
import { getContacts } from "../controllers/user/getContactsController.js";
import { searchUsers } from "../controllers/user/searchUsersController.js";

const router = express.Router();

// Get current user profile
router.get("/me", verifyToken, getMe);

// Update profile fields
router.put("/me/name", verifyToken, updateName);
router.put("/me/bio", verifyToken, updateBio);
router.put("/me/username", verifyToken, updateUsername);

// Search users
router.get("/search", verifyToken, searchUsers);

// Get contacts (friends list)
router.get("/contacts", verifyToken, getContacts);

// Add friend
router.post("/friends/:userId", verifyToken, addFriend);

export default router;
