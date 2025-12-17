/**
 * Service to handle Socket.IO emissions and room management.
 */
export class SocketService {
    constructor(io) {
        this.io = io;
        this.chatNamespace = io.of("/chat");
    }

    /**
     * Emit a message to a specific user.
     * Handles multi-device (room) routing via Redis adapter if configured.
     */
    emitToUser(userId, event, data) {
        this.chatNamespace.to(userId.toString()).emit(event, data);
    }

    /**
     * Broadcast conversation update to both participants.
     */
    emitConversationUpdate(senderId, receiverId, updatePayload) {
        // 1. To Sender
        this.emitToUser(senderId, "conversation_updated", updatePayload);

        // 2. To Receiver (swapping otherUserId)
        this.emitToUser(receiverId, "conversation_updated", {
            ...updatePayload,
            otherUserId: senderId // Receiver sees Sender as the "other"
        });
    }

    /**
     * Emit typing status.
     */
    emitTyping(currentUserId, targetUserId, isTyping) {
        const event = isTyping ? "typing_start" : "typing_stop";
        this.emitToUser(targetUserId, event, { fromUserId: currentUserId });
    }

    /**
     * Emit user status changes to a list of friends.
     */
    emitUserStatus(userId, status, friendIds = []) {
        friendIds.forEach(friendId => {
            this.emitToUser(friendId, "update_user_status", { userId, onlineStatus: status });
        });
    }

    /**
     * Emit read receipts
     */
    emitMessagesRead(senderId, readerId, messageIds) {
        this.emitToUser(senderId, "messages_read", {
            byUserId: readerId,
            messageIds
        });
    }
}

let socketServiceInstance = null;

export const initSocketService = (io) => {
    socketServiceInstance = new SocketService(io);
    return socketServiceInstance;
};

export const getSocketService = () => {
    if (!socketServiceInstance) {
        throw new Error("SocketService not initialized!");
    }
    return socketServiceInstance;
};
