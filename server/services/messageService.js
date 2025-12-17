import Message from "../models/Message.js";
import Conversation from "../models/Conversation.js";
import sanitizeHtml from "sanitize-html";

/**
 * Service to handle Message and Conversation database operations.
 */
export class MessageService {

    /**
     * Create and save a new message.
     * Updates the parent conversation with lastMessage details.
     */
    static async createMessage({ senderId, receiverId, content, type, conversationId }) {
        // 1. Sanitize content
        const cleanContent = sanitizeHtml(content, {
            allowedTags: [],
            allowedAttributes: {},
            disallowedTagsMode: "escape",
        }).trim();

        if (!cleanContent) {
            throw new Error("Message content is empty after sanitization");
        }

        // 2. Create Message
        const newMessage = new Message({
            senderId,
            receiverId,
            content: cleanContent,
            type: type || "text",
            status: "sent",
            conversationId,
            timestamp: new Date()
        });

        await newMessage.save();

        // 3. Update Conversation (Fire & Forget mostly, but we await for consistency)
        await Conversation.findByIdAndUpdate(conversationId, {
            lastMessage: cleanContent,
            lastMessageTime: newMessage.timestamp,
        });

        return newMessage;
    }

    /**
     * Get messages for a specific conversation.
     * supports pagination.
     */
    static async getMessages({ userId, contactId, page = 1, limit = 20 }) {
        const skip = (page - 1) * limit;

        const messages = await Message.find({
            $or: [
                { senderId: userId, receiverId: contactId },
                { senderId: contactId, receiverId: userId },
            ],
        })
            .sort({ timestamp: -1 }) // Get newest first
            .skip(skip)
            .limit(limit);

        const totalCount = await Message.countDocuments({
            $or: [
                { senderId: userId, receiverId: contactId },
                { senderId: contactId, receiverId: userId },
            ],
        });

        // Reverse to show oldest first in the UI list if needed, 
        // but typically UI prepends. We'll return as retrieved (newest first) 
        // or reverse if the UI expects time-ascending.
        // Standard chat UI usually wants time-ascending (oldest -> newest).
        return {
            messages: messages.reverse(),
            hasMore: totalCount > skip + messages.length
        };
    }

    /**
     * Get all conversations for a user.
     */
    static async getConversations(userId) {
        const conversations = await Conversation.find({
            members: { $in: [userId] }
        })
            .populate("members", "name username email profile.avatars onlineStatus lastSeen")
            .sort({ lastMessageTime: -1 });

        return conversations.map(conv => {
            const otherUser = conv.members.find(m => m._id.toString() !== userId.toString());
            if (!otherUser) return null;

            const currentAvatar = otherUser.profile?.avatars?.find(a => a.isCurrent);

            return {
                _id: otherUser._id,
                name: otherUser.name,
                username: otherUser.username,
                avatar: currentAvatar?.url || "",
                onlineStatus: otherUser.onlineStatus || false,
                lastSeen: otherUser.lastSeen,
                conversationId: conv._id,
                lastMessage: conv.lastMessage || "",
                lastMessageTime: conv.lastMessageTime || null,
                unreadCount: 0 // TODO: Add unread count logic
            };
        }).filter(Boolean);
    }

    /**
     * Start or get existing conversation.
     */
    static async startConversation(userId, targetUserId) {
        let conversation = await Conversation.findOne({
            members: { $all: [userId, targetUserId] },
        });

        if (!conversation) {
            conversation = await Conversation.create({
                members: [userId, targetUserId],
                lastMessage: "",
                lastMessageTime: new Date(),
            });
        }

        return conversation;
    }

    /**
     * Mark messages as read.
     */
    static async markMessagesAsRead(userId, senderId, messageIds = []) {
        const filter = {
            senderId: senderId,
            receiverId: userId,
            status: { $ne: "read" } // only update unread
        };

        if (messageIds.length > 0) {
            filter._id = { $in: messageIds };
        }

        const result = await Message.updateMany(filter, { $set: { status: "read" } });
        return result.modifiedCount;
    }
}
