// server/models/User.js
import mongoose from "mongoose";

const UserSchema = new mongoose.Schema({
  name: { type: String, required: true },
  username: { type: String, required: true, unique: true },
  email: { type: String, required: true, unique: true },
  passwordHash: { type: String, required: true },
  profile: {
    avatars: [
      {
        url: { type: String, required: true },
        publicId: { type: String, required: true }, // New field for Cloudinary public ID
        isCurrent: { type: Boolean, default: false },
        uploadedAt: { type: Date, default: Date.now }
      }
    ],
    bio: { type: String, default: "" },
    avatarVisibility: { type: String, enum: ["everyone", "contacts", "nobody"], default: "everyone" },
    avatarCount: { type: Number, default: 0 }
  },
  onlineStatus: { type: Boolean, default: false },
  lastSeen: { type: Date, default: Date.now },
  friends: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
  blocked: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

const User = mongoose.model("User", UserSchema);
export default User;
