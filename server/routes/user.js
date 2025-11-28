// server/routes/user.js
import express from "express";
import verifyToken from "../middleware/verifyToken.js";
import {
  getMe,
  updateName,
  updateBio,
  updateUsername,
  updateAvatar,
  upload,
} from "../controllers/userController.js";
import { searchUsers } from "../controllers/userController.js";
import { addFriend } from "../controllers/user/addFriendController.js";


const router = express.Router();

router.get("/me", verifyToken, getMe);
router.put("/me/name", verifyToken, updateName);
router.put("/me/bio", verifyToken, updateBio);
router.put("/me/username", verifyToken, updateUsername);
router.put("/me/avatar", verifyToken, upload.single("avatar"), updateAvatar);
// Add search route
router.get("/search", verifyToken, searchUsers);
// Add friend route
router.post("/friends/:userId", verifyToken, addFriend);

export default router;
