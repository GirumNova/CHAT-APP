import express from "express";
import path from "path";
import verifyToken from "../middleware/verifyToken.js";
import multer from "multer";
import { getAvatars } from "../controllers/user/avatar/getAvatarsController.js";
import { switchAvatar } from "../controllers/user/avatar/switchAvatarController.js";
import { uploadAvatar } from "../controllers/user/avatar/uploadAvatarController.js";
import { deleteAvatar } from "../controllers/user/avatar/deleteAvatarController.js";

const router = express.Router();

// Configure multer for memory storage (for Cloudinary upload)
const storage = multer.memoryStorage();
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  fileFilter: (req, file, cb) => {
    const allowedExtensions = /\.(jpeg|jpg|png|gif|webp)$/i;
    const allowedMimeTypes = /^image\/(jpeg|jpg|png|gif|webp)$/i;
    const extname = allowedExtensions.test(path.extname(file.originalname));
    const mimetype = allowedMimeTypes.test(file.mimetype);
    if (mimetype && extname) {
      return cb(null, true);
    }
    cb(new Error("Only image files (jpeg, jpg, png, gif, webp) are allowed"));
  },
});

// Get all avatars for current user
router.get("/", verifyToken, getAvatars);

// Switch current avatar
router.put("/switch", verifyToken, switchAvatar);

// Upload new avatar
router.post("/upload", verifyToken, upload.single("avatar"), uploadAvatar);

// Delete avatar
router.delete("/:avatarId", verifyToken, deleteAvatar);

export default router;

