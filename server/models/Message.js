// server/models/Message.js
import mongoose from "mongoose";

const MessageSchema = new mongoose.Schema({
  senderId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  receiverId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  content: { type: String, required: true, trim: true },
  type: { type: String, enum: ["text", "image", "file"], default: "text" },
  timestamp: { type: Date, default: Date.now, immutable: true },
  status: { type: String, enum: ["sent", "delivered", "read"], default: "sent" },
  readAt: { type: Date }, // optional: track exact read time
  conversationId: { type: mongoose.Schema.Types.ObjectId, ref: "Conversation", required: true },
});

// Indexes for faster querying
MessageSchema.index({ senderId: 1, receiverId: 1, timestamp: 1 });
MessageSchema.index({ receiverId: 1, senderId: 1, timestamp: 1 });
MessageSchema.index({ conversationId: 1, timestamp: -1 });

const Message = mongoose.model("Message", MessageSchema);
export default Message;
