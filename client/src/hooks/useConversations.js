import { useState, useEffect, useCallback } from "react";
import { useSocket } from "./useSocket";
import api from "../api/axios";

export const useConversations = () => {
    const { socket, user } = useSocket();
    const [conversations, setConversations] = useState([]);
    const [loading, setLoading] = useState(true);

    // Fetch all active conversations
    const fetchConversations = useCallback(async () => {
        try {
            setLoading(true);
            const res = await api.get("/messages/conversations");
            setConversations(res.data.data || []);
        } catch (err) {
            console.error("Failed to fetch conversations", err);
        } finally {
            setLoading(false);
        }
    }, []);

    // Initial load
    useEffect(() => {
        if (user?._id) fetchConversations();
    }, [user?._id, fetchConversations]);

    // Socket: Update List
    useEffect(() => {
        if (!socket) return;

        const handleUpdate = ({ conversationId, lastMessage, lastMessageTime, otherUserId }) => {
            setConversations((prev) => {
                const index = prev.findIndex(c => c.conversationId === conversationId || c._id === otherUserId);

                // New conversation? Refetch to get full details (avatar, name, etc)
                if (index === -1) {
                    fetchConversations();
                    return prev;
                }

                // Update existing
                const updated = {
                    ...prev[index],
                    lastMessage,
                    lastMessageTime,
                    conversationId
                };

                const newList = [...prev];
                newList.splice(index, 1);
                newList.unshift(updated);
                return newList;
            });
        };

        const handleStatus = ({ userId, onlineStatus }) => {
            setConversations((prev) => prev.map(c =>
                c._id === userId ? { ...c, onlineStatus } : c
            ));
        };

        socket.on("conversation_updated", handleUpdate);
        socket.on("update_user_status", handleStatus);

        return () => {
            socket.off("conversation_updated", handleUpdate);
            socket.off("update_user_status", handleStatus);
        };
    }, [socket, fetchConversations]);

    return { conversations, loading, refetch: fetchConversations };
};
