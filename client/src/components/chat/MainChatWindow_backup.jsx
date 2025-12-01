// client/src/components/chat/MainChatWindow.jsx
import React, { useState, useEffect, useRef, useContext } from "react";
import { AuthContext } from "../../context/AuthContext";
import api from "../../api/axios";
import { getSocket } from "../../api/socket";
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

  // Scroll to bottom when messages change
  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Fetch messages when contact is selected
  useEffect(() => {
    if (selectedContact) {
      fetchMessages();
      // Mark messages as read
      if (socket) {
        socket.emit("read_message", { fromUserId: selectedContact._id });
      }
    } else {
      setMessages([]);
    }
  }, [selectedContact, socket]);

  // Listen for new messages
  useEffect(() => {
    if (!socket || !selectedContact) return;

    const handleReceiveMessage = (message) => {
      // Only add message if it's from the selected contact
      if (
        message.senderId === selectedContact._id ||
        message.receiverId === selectedContact._id
      ) {
        setMessages((prev) => {
          // Avoid duplicates
          if (prev.some((m) => m._id === message._id)) {
            return prev;
          }
          return [...prev, message];
        });

        // Mark as read if it's a new message from selected contact
        if (message.senderId === selectedContact._id) {
          socket.emit("read_message", { fromUserId: selectedContact._id });
        }
      }
    };

    // Handle message sent confirmation (replace temp message with real one)
    const handleMessageSent = (message) => {
      if (
        message.senderId === user?._id &&
        (message.receiverId === selectedContact._id || message.senderId === selectedContact._id)
      ) {
        setMessages((prev) => {
          // Remove temp message and add real message
          const filtered = prev.filter((m) => !m._id?.startsWith("temp-"));
          // Avoid duplicates
          if (filtered.some((m) => m._id === message._id)) {
            return filtered;
          }
          return [...filtered, message];
        });
      }
    };

    const handleMessageDelivered = (data) => {
      setMessages((prev) =>
        prev.map((msg) =>
          msg._id === data.messageId ? { ...msg, status: "delivered" } : msg
        )
      );
    };

    const handleMessagesRead = (data) => {
      if (data.byUserId === selectedContact._id) {
        setMessages((prev) =>
          prev.map((msg) =>
            msg.senderId === user?._id && msg.status === "delivered"
              ? { ...msg, status: "read" }
              : msg
          )
        );
      }
    };

    const handleTypingStart = (data) => {
      if (data.fromUserId === selectedContact._id) {
        setTyping(true);
      }
    };

    const handleTypingStop = (data) => {
      if (data.fromUserId === selectedContact._id) {
        setTyping(false);
      }
    };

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
    };
  }, [socket, selectedContact, user]);

  const fetchMessages = async () => {
    if (!selectedContact) return;

    try {
      setLoading(true);
      const res = await api.get(`/messages/${selectedContact._id}`);
      setMessages(res.data || []);
    } catch (err) {
      console.error("Error fetching messages:", err);
      setMessages([]);
    } finally {
      setLoading(false);
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !selectedContact || sending) return;

    const messageContent = newMessage.trim();
    setNewMessage("");
    setSending(true);

    try {
      // Emit message via Socket.IO
      if (socket) {
        socket.emit("send_message", {
          toUserId: selectedContact._id,
          content: messageContent,
          type: "text",
        });

        // Optimistically add message to UI
        const tempMessage = {
          _id: `temp-${Date.now()}`,
          senderId: user._id,
          receiverId: selectedContact._id,
          content: messageContent,
          type: "text",
          status: "sent",
          timestamp: new Date(),
        };
        setMessages((prev) => [...prev, tempMessage]);
      }
    } catch (err) {
      console.error("Error sending message:", err);
    } finally {
      setSending(false);
    }
  };

  // Handle typing indicator
  const handleTyping = () => {
    if (!socket || !selectedContact) return;

    // Clear existing timeout
    if (typingTimeout) {
      clearTimeout(typingTimeout);
    }

    // Emit typing start
    socket.emit("typing_start", { toUserId: selectedContact._id });

    // Set timeout to stop typing
    const timeout = setTimeout(() => {
      socket.emit("typing_stop", { toUserId: selectedContact._id });
      setTypingTimeout(null);
    }, 1000);

    setTypingTimeout(timeout);
  };

  // Get message status icon
  const getStatusIcon = (status) => {
    switch (status) {
      case "read":
        return "✓✓";
      case "delivered":
        return "✓✓";
      case "sent":
        return "✓";
      default:
        return "";
    }
  };

  // Get contact avatar
  const getContactAvatar = (contact) => {
    if (contact?.avatar) return contact.avatar;
    return contact?.name?.[0]?.toUpperCase() || contact?.username?.[0]?.toUpperCase() || "?";
  };

  // Empty state when no contact is selected
  if (!selectedContact) {
    return (
      <div className="flex-1 flex items-center justify-center bg-[#0F0F11] animate-fade-in">
        <div className="text-center p-8 max-w-md">
          <div className="mb-6">
            <div className="w-24 h-24 mx-auto rounded-full bg-[#00A3FF] bg-opacity-10 flex items-center justify-center mb-4">
              <FiMessageCircle className="text-[#00A3FF]" size={48} />
            </div>
          </div>
          <h3 className="text-2xl font-semibold text-[#FFFFFF] mb-2">
            Select a conversation to start chatting
          </h3>
          <p className="text-[#FFFFFF] opacity-60">
            Choose a conversation from the list to view your messages
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col bg-[#0F0F11]">
      {/* Chat Header */}
      <div className="p-4 border-b border-[rgba(255,255,255,0.08)] bg-[#0F0F11]">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            {typeof getContactAvatar(selectedContact) === "string" &&
            getContactAvatar(selectedContact).startsWith("http") ? (
              <img
                src={getContactAvatar(selectedContact)}
                alt={selectedContact.name || selectedContact.username}
                className="w-10 h-10 rounded-full object-cover"
              />
            ) : (
              <div className="w-10 h-10 rounded-full bg-[#00A3FF] flex items-center justify-center text-white font-semibold">
                {getContactAvatar(selectedContact)}
              </div>
            )}
            <div>
              <h3 className="font-semibold text-[#FFFFFF] text-sm">
                {selectedContact.name || selectedContact.username}
              </h3>
              <p className="text-xs text-[#FFFFFF] opacity-60">
                {selectedContact.onlineStatus ? (
                  <span className="flex items-center gap-1.5">
                    <span className="w-2 h-2 bg-[#00A3FF] rounded-full"></span>
                    Online
                  </span>
                ) : (
                  "Offline"
                )}
              </p>
            </div>
          </div>
          
          {/* Action Buttons */}
          <div className="flex items-center gap-2">
            <button
              className="p-2 text-[#FFFFFF] opacity-60 hover:opacity-100 hover:bg-[rgba(255,255,255,0.08)] rounded-lg transition-all duration-200"
              aria-label="Call"
            >
              <FiPhone size={20} />
            </button>
            <button
              className="p-2 text-[#FFFFFF] opacity-60 hover:opacity-100 hover:bg-[rgba(255,255,255,0.08)] rounded-lg transition-all duration-200"
              aria-label="Video call"
            >
              <FiPhoneCall size={20} />
            </button>
            <button
              onClick={onInfoClick}
              className="p-2 text-[#FFFFFF] opacity-60 hover:opacity-100 hover:bg-[rgba(255,255,255,0.08)] rounded-lg transition-all duration-200"
              aria-label="Info"
            >
              <FiInfo size={20} />
            </button>
          </div>
        </div>
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar">
        {loading ? (
          <div className="flex items-center justify-center h-full">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#00A3FF]"></div>
          </div>
        ) : messages.length === 0 ? (
          <div className="flex items-center justify-center h-full text-[#FFFFFF] opacity-60">
            No messages yet. Start the conversation!
          </div>
        ) : (
          messages.map((message) => {
            const isSent = message.senderId === user?._id;
            const isTemp = message._id?.startsWith("temp-");

            return (
              <div
                key={message._id}
                className={`flex ${isSent ? "justify-end" : "justify-start"} animate-fade-in`}
              >
                <div
                  className={`max-w-[70%] rounded-2xl px-4 py-2.5 ${
                    isSent
                      ? "bg-[#00A3FF] text-white"
                      : "bg-[#1A1A1C] text-[#FFFFFF]"
                  }`}
                >
                  <p className="break-words text-sm">{message.content}</p>
                  <div
                    className={`flex items-center justify-end gap-1.5 mt-1.5 text-xs ${
                      isSent ? "text-white opacity-70" : "text-[#FFFFFF] opacity-60"
                    }`}
                  >
                    <span>{moment(message.timestamp).format("HH:mm")}</span>
                    {isSent && (
                      <span className="ml-1">{getStatusIcon(message.status)}</span>
                    )}
                    {isTemp && (
                      <span className="ml-1 animate-pulse text-xs">Sending...</span>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}

        {/* Typing Indicator */}
        {typing && (
          <div className="flex justify-start animate-fade-in">
            <div className="bg-[#1A1A1C] rounded-2xl px-4 py-2.5">
              <div className="flex gap-1.5">
                <div className="w-2 h-2 bg-[#FFFFFF] opacity-60 rounded-full animate-bounce"></div>
                <div className="w-2 h-2 bg-[#FFFFFF] opacity-60 rounded-full animate-bounce" style={{ animationDelay: "0.2s" }}></div>
                <div className="w-2 h-2 bg-[#FFFFFF] opacity-60 rounded-full animate-bounce" style={{ animationDelay: "0.4s" }}></div>
              </div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Message Input */}
      <div className="p-4 border-t border-[rgba(255,255,255,0.08)] bg-[#0F0F11]">
        <form onSubmit={handleSendMessage} className="flex items-center gap-2">
          <button
            type="button"
            className="p-2.5 text-[#FFFFFF] opacity-60 hover:opacity-100 hover:bg-[rgba(255,255,255,0.08)] rounded-lg transition-all duration-200"
            aria-label="Attach file"
          >
            <FiPaperclip size={20} />
          </button>
          <input
            ref={inputRef}
            type="text"
            value={newMessage}
            onChange={(e) => {
              setNewMessage(e.target.value);
              handleTyping();
            }}
            placeholder="Type a message..."
            className="flex-1 px-4 py-2.5 bg-[#111113] border border-[rgba(255,255,255,0.08)] rounded-lg text-[#FFFFFF] placeholder-[#FFFFFF] placeholder-opacity-60 focus:outline-none focus:border-[#00A3FF] focus:ring-1 focus:ring-[#00A3FF] transition-all duration-200"
            disabled={sending}
          />
          <button
            type="button"
            className="p-2.5 text-[#FFFFFF] opacity-60 hover:opacity-100 hover:bg-[rgba(255,255,255,0.08)] rounded-lg transition-all duration-200"
            aria-label="Emoji"
          >
            <FiSmile size={20} />
          </button>
          <button
            type="submit"
            disabled={!newMessage.trim() || sending}
            className="p-2.5 bg-[#00A3FF] text-white rounded-lg hover:bg-[#0090E6] transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-[#00A3FF] focus:outline-none focus:ring-2 focus:ring-[#00A3FF] focus:ring-offset-2 focus:ring-offset-[#0F0F11]"
            aria-label="Send message"
          >
            <FiSend size={20} />
          </button>
        </form>
      </div>
    </div>
  );
}


