// client/src/components/chat/MainChatWindow.jsx
import React, { useState, useEffect, useRef, useContext } from "react";
import { AuthContext } from "../../context/AuthContext";
import api from "../../api/axios";
import moment from "moment";
import { FiSend, FiPaperclip, FiSmile, FiPhone, FiPhoneCall, FiInfo, FiMessageCircle } from "react-icons/fi";

export default function MainChatWindow({ selectedContact, onInfoClick }) {
  const { user, socket } = useContext(AuthContext);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [typing, setTyping] = useState(false);
  const [typingTimeout, setTypingTimeout] = useState(null);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => { scrollToBottom(); }, [messages]);

  useEffect(() => {
    if (selectedContact) {
      fetchMessages();
      if (socket) socket.emit("read_message", { fromUserId: selectedContact._id });
    } else setMessages([]);
  }, [selectedContact, socket]);

  useEffect(() => {
    if (!socket || !selectedContact) return;

    const handleReceiveMessage = (message) => {
      if (message.senderId === selectedContact._id || message.receiverId === selectedContact._id) {
        setMessages((prev) => prev.some(m => m._id === message._id) ? prev : [...prev, message]);
        if (message.senderId === selectedContact._id) socket.emit("read_message", { fromUserId: selectedContact._id });
      }
    };

    const handleMessageSent = (message) => {
      if (message.senderId === user?._id) {
        setMessages((prev) => {
          const filtered = prev.filter((m) => !m._id?.startsWith("temp-"));
          return filtered.some(m => m._id === message._id) ? filtered : [...filtered, message];
        });
      }
    };

    const handleMessageDelivered = (data) => {
      setMessages(prev => prev.map(msg => msg._id === data.messageId ? { ...msg, status: "delivered" } : msg));
    };

    const handleMessagesRead = (data) => {
      if (data.byUserId === selectedContact._id) {
        setMessages(prev => prev.map(msg =>
          msg.senderId === user?._id && msg.status === "delivered" ? { ...msg, status: "read" } : msg
        ));
      }
    };

    const handleTypingStart = (data) => { if (data.fromUserId === selectedContact._id) setTyping(true); };
    const handleTypingStop = (data) => { if (data.fromUserId === selectedContact._id) setTyping(false); };

    socket.on("receive_message", handleReceiveMessage);
    socket.on("message_sent", handleMessageSent);
    socket.on("message_delivered", handleMessageDelivered);
    socket.on("messages_read", handleMessagesRead);
    socket.on("typing_start", handleTypingStart);
    socket.on("typing_stop", handleTypingStop);

    return () => {
      socket.off("receive_message", handleReceiveMessage);
      socket.off("message_sent", handleMessageSent);
      socket.off("message_delivered", handleMessageDelivered);
      socket.off("messages_read", handleMessagesRead);
      socket.off("typing_start", handleTypingStart);
      socket.off("typing_stop", handleTypingStop);
      if (typingTimeout) clearTimeout(typingTimeout);
    };
  }, [socket, selectedContact, user, typingTimeout]);

  const fetchMessages = async () => {
    if (!selectedContact) return;
    try { setLoading(true); const res = await api.get(`/messages/${selectedContact._id}`); setMessages(res.data || []); }
    catch (err) { console.error("Error fetching messages:", err); setMessages([]); }
    finally { setLoading(false); }
  };

  const scrollToBottom = () => { messagesEndRef.current?.scrollIntoView({ behavior: "smooth" }); };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !selectedContact || sending) return;

    const content = newMessage.trim();
    setNewMessage(""); setSending(true);

    try {
      if (socket) {
        socket.emit("send_message", { toUserId: selectedContact._id, content, type: "text" });

        const tempMessage = {
          _id: `temp-${Date.now()}`,
          senderId: user._id,
          receiverId: selectedContact._id,
          content,
          type: "text",
          status: "sent",
          timestamp: new Date(),
        };
        setMessages(prev => [...prev, tempMessage]);
      }
    } catch (err) { console.error("Error sending message:", err); }
    finally { setSending(false); }
  };

  const handleTyping = () => {
    if (!socket || !selectedContact) return;
    if (typingTimeout) clearTimeout(typingTimeout);

    socket.emit("typing_start", { toUserId: selectedContact._id });
    const timeout = setTimeout(() => { socket.emit("typing_stop", { toUserId: selectedContact._id }); setTypingTimeout(null); }, 1500);
    setTypingTimeout(timeout);
  };

  const getStatusIcon = (status) => status === "read" || status === "delivered" ? "✓✓" : status === "sent" ? "✓" : "";
  const getContactAvatar = (contact) => contact?.avatar || contact?.name?.[0]?.toUpperCase() || contact?.username?.[0]?.toUpperCase() || "?";

  if (!selectedContact) return (
    <div className="flex-1 flex items-center justify-center bg-[#0F0F11] animate-fade-in">
      <div className="text-center p-8 max-w-md">
        <div className="mb-6">
          <div className="w-24 h-24 mx-auto rounded-full bg-[#00A3FF] bg-opacity-10 flex items-center justify-center mb-4">
            <FiMessageCircle className="text-[#00A3FF]" size={48} />
          </div>
        </div>
        <h3 className="text-2xl font-semibold text-[#FFFFFF] mb-2">Select a conversation to start chatting</h3>
        <p className="text-[#FFFFFF] opacity-60">Choose a conversation from the list to view your messages</p>
      </div>
    </div>
  );

  return (
    <div className="flex-1 flex flex-col bg-[#0F0F11]">
      {/* Chat Header & Messages Area & Input stays same */}
      {/* Paste your existing JSX for rendering chat UI here */}
    </div>
  );
}
