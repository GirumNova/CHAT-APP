import { useState, useEffect, useReducer, useRef } from "react";
import { useSocket } from "./useSocket";
import api from "../api/axios";

// Reducer for message list management
const messagesReducer = (state, action) => {
    switch (action.type) {
        case "SET":
            return action.payload.sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
        case "ADD":
            if (state.some(m => m._id === action.payload._id)) return state;
            const newStateAdd = [...state, action.payload];
            return newStateAdd.sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));

        case "REPLACE_TEMP":
            const newStateReplace = state.map(m =>
                m._id === action.payload.tempId ? { ...action.payload.newMessage, status: "sent" } : m
            );
            return newStateReplace.sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));

        case "PREPEND":
            const uniqueMessages = action.payload.filter(m => !state.some(e => e._id === m._id));
            const newStatePrepend = [...uniqueMessages, ...state];
            return newStatePrepend.sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
        case "UPDATE_STATUS":
            return state.map(m => m._id === action.payload.messageId ? { ...m, status: action.payload.status } : m);
        case "MARK_READ":
            return state.map(m => m.senderId === action.payload.userId ? { ...m, status: "read" } : m);
        default:
            return state;
    }
};

export const useChat = (selectedContact) => {
    const { socket, user } = useSocket();
    const [messages, dispatch] = useReducer(messagesReducer, []);
    const [loading, setLoading] = useState(false);
    const [typingUsers, setTypingUsers] = useState([]);

    const typingTimeoutRef = useRef({});

    // Fetch Messages
    useEffect(() => {
        if (!selectedContact || !user) return;

        const loadMessages = async () => {
            setLoading(true);
            try {
                const res = await api.get(`/messages/${selectedContact._id}`);
                dispatch({ type: "SET", payload: res.data.messages || [] });

                // Mark read
                if (socket && res.data.messages.length > 0) {
                    socket.emit("read_message", { fromUserId: selectedContact._id });
                }
            } catch (err) {
                console.error("Load messages failed", err);
            } finally {
                setLoading(false);
            }
        };

        loadMessages();
    }, [selectedContact?._id, socket]);

    // Socket Events
    useEffect(() => {
        if (!socket || !selectedContact) return;

        const handleReceive = (msg) => {
            if (msg.senderId === selectedContact._id || msg.receiverId === selectedContact._id) {
                dispatch({ type: "ADD", payload: msg });
                if (msg.senderId === selectedContact._id) {
                    socket.emit("read_message", { fromUserId: selectedContact._id, messageIds: [msg._id] });
                }
            }
        };

        const handleSent = (msg) => {
            // Confirmation from server (or echoing back to other tabs)
            if (msg.senderId === user._id) {
                if (msg.clientTempId) {
                    dispatch({
                        type: "REPLACE_TEMP",
                        payload: { tempId: msg.clientTempId, newMessage: msg }
                    });
                } else {
                    dispatch({ type: "ADD", payload: msg });
                }
            }
        };

        const handleRead = ({ byUserId }) => {
            if (byUserId === selectedContact._id) {
                dispatch({ type: "MARK_READ", payload: { userId: byUserId } });
            }
        };

        const handleTypingStart = ({ fromUserId }) => {
            if (fromUserId === selectedContact._id) setTypingUsers(p => [...p, fromUserId]);
        };

        const handleTypingStop = ({ fromUserId }) => {
            if (fromUserId === selectedContact._id) setTypingUsers(p => p.filter(id => id !== fromUserId));
        };

        socket.on("receive_message", handleReceive);
        socket.on("message_sent", handleSent);
        socket.on("messages_read", handleRead);
        socket.on("typing_start", handleTypingStart);
        socket.on("typing_stop", handleTypingStop);

        return () => {
            socket.off("receive_message", handleReceive);
            socket.off("message_sent", handleSent);
            socket.off("messages_read", handleRead);
            socket.off("typing_start", handleTypingStart);
            socket.off("typing_stop", handleTypingStop);
        };
    }, [socket, selectedContact]);

    // Send Action
    const sendMessage = async (content, conversationId) => {
        if (!socket) return;

        let finalConvId = conversationId;
        if (!finalConvId) {
            // Auto-create
            const res = await api.post("/messages/start", { userId: selectedContact._id });
            finalConvId = res.data.data?.conversationId;
        }

        const tempId = `temp-${Date.now()}`;
        // Optimistic
        dispatch({
            type: "ADD", payload: {
                _id: tempId,
                senderId: user._id,
                receiverId: selectedContact._id,
                content,
                status: "sent",
                timestamp: new Date().toISOString()
            }
        });

        socket.emit("send_message", {
            toUserId: selectedContact._id,
            conversationId: finalConvId,
            content,
            clientTempId: tempId
        });

        return finalConvId;
    };

    const sendTyping = (isTyping) => {
        if (!socket || !selectedContact) return;
        socket.emit(isTyping ? "typing_start" : "typing_stop", { toUserId: selectedContact._id });
    };

    return { messages, loading, sendMessage, sendTyping, typingUsers };
};
