// server/models/User.js
import mongoose from "mongoose";

const UserSchema = new mongoose.Schema({
  name: { type: String, required: true },
  username: { 
    type: String, 
    required: true, 
    unique: true,
    validate: {
      validator: function(v) {
        // Username must start with @ and contain only letters and numbers after @
        // Total length: 3-20 characters (including @)
        return /^@[A-Za-z0-9]{2,19}$/.test(v);
      },
      message: "Username must start with @ and can contain only letters and numbers. Example: @Ayaya12"
    }
  },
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
  friends: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" , default: []}],
  blocked: [{ type: mongoose.Schema.Types.ObjectId, ref: "User", default: [] }],
  resetToken: { type: String },
  resetTokenExpiry: { type: Date },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

const User = mongoose.model("User", UserSchema);
export default User;
