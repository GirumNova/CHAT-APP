// client/src/components/chat/ChatListPanel.jsx
import React, { useState, useEffect, useContext, useRef } from "react";
import { AuthContext } from "../../context/AuthContext";
import api from "../../api/axios";
import { getSocket } from "../../api/socket";
import { FiSearch, FiX, FiPlus } from "react-icons/fi";
import moment from "moment";

export default function ChatListPanel({ selectedContact, onSelectContact }) {
  const { user, socket } = useContext(AuthContext);
  const [contacts, setContacts] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const searchInputRef = useRef(null);

  // Fetch contacts (friends list)
  useEffect(() => {
    fetchContacts();
  }, [user]);

  // Listen for online status updates
  useEffect(() => {
    if (!socket) return;

    const handleStatusUpdate = (data) => {
      setContacts((prev) =>
        prev.map((contact) =>
          contact._id === data.userId
            ? { ...contact, onlineStatus: data.onlineStatus }
            : contact
        )
      );
    };

    socket.on("update_user_status", handleStatusUpdate);

    return () => {
      socket.off("update_user_status", handleStatusUpdate);
    };
  }, [socket]);

  // Fetch last messages for each contact
  useEffect(() => {
    if (contacts.length > 0 && socket) {
      // This would ideally be a batch endpoint, but for now we'll fetch individually
      // In a real app, you'd want to optimize this
    }
  }, [contacts, socket]);

  const fetchContacts = async () => {
    try {
      setLoading(true);
      const res = await api.get("/users/contacts");
      setContacts(res.data.contacts || []);
    } catch (err) {
      console.error("Error fetching contacts:", err);
      setContacts([]);
    } finally {
      setLoading(false);
    }
  };

  // Filter contacts based on search query
  const filteredContacts = contacts.filter((contact) => {
    if (!searchQuery.trim()) return true;
    const query = searchQuery.toLowerCase();
    return (
      contact.name?.toLowerCase().includes(query) ||
      contact.username?.toLowerCase().includes(query)
    );
  });

  // Get current avatar for a contact
  const getContactAvatar = (contact) => {
    if (contact.avatar) return contact.avatar;
    return contact.name?.[0]?.toUpperCase() || contact.username?.[0]?.toUpperCase() || "?";
  };

  // Handle contact selection
  const handleContactClick = (contact) => {
    onSelectContact(contact);
  };

  // Clear search
  const clearSearch = () => {
    setSearchQuery("");
    searchInputRef.current?.focus();
  };

  // Handle start new chat (for now, just focus search)
  const handleStartNewChat = () => {
    searchInputRef.current?.focus();
  };

  return (
    <div className="w-[300px] bg-[#141416] flex flex-col border-r border-[rgba(255,255,255,0.08)]">
      {/* Header with Search */}
      <div className="p-4 border-b border-[rgba(255,255,255,0.08)]">
        {/* Start New Chat Button */}
        <button
          onClick={handleStartNewChat}
          className="w-full mb-3 py-2.5 bg-[#00A3FF] text-white font-semibold rounded-lg hover:bg-[#0090E6] transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-[#00A3FF] focus:ring-offset-2 focus:ring-offset-[#141416] flex items-center justify-center gap-2"
        >
          <FiPlus size={18} />
          <span>Start New Chat</span>
        </button>

        {/* Search Bar */}
        <div className="relative">
          <FiSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-[#FFFFFF] opacity-60" size={18} />
          <input
            ref={searchInputRef}
            type="text"
            placeholder="Search conversations..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-10 py-2.5 bg-[#111113] border border-[rgba(255,255,255,0.08)] rounded-lg text-[#FFFFFF] placeholder-[#FFFFFF] placeholder-opacity-60 focus:outline-none focus:border-[#00A3FF] focus:ring-1 focus:ring-[#00A3FF] transition-all duration-200"
          />
          {searchQuery && (
            <button
              onClick={clearSearch}
              className="absolute right-3 top-1/2 transform -translate-y-1/2 text-[#FFFFFF] opacity-60 hover:opacity-100 transition-colors"
              aria-label="Clear search"
            >
              <FiX size={18} />
            </button>
          )}
        </div>
      </div>

      {/* Chat List */}
      <div className="flex-1 overflow-y-auto custom-scrollbar">
        {loading ? (
          <div className="flex items-center justify-center h-32">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#00A3FF]"></div>
          </div>
        ) : filteredContacts.length === 0 ? (
          <div className="p-4 text-center text-[#FFFFFF] opacity-60 text-sm">
            {searchQuery ? "No conversations found" : "No conversations yet. Start a new chat!"}
          </div>
        ) : (
          <div className="p-2">
            {filteredContacts.map((contact) => {
              const isSelected = selectedContact?._id === contact._id;
              
              return (
                <button
                  key={contact._id}
                  onClick={() => handleContactClick(contact)}
                  className={`
                    w-full p-3 rounded-lg mb-1 text-left transition-all duration-200
                    ${isSelected
                      ? "bg-[rgba(255,255,255,0.12)] border border-[#00A3FF] shadow-[0_0_12px_rgba(0,163,255,0.3)]"
                      : "hover:bg-[rgba(255,255,255,0.08)] border border-transparent"
                    }
                  `}
                >
                  <div className="flex items-center gap-3">
                    {/* Avatar */}
                    <div className="relative flex-shrink-0">
                      {typeof getContactAvatar(contact) === "string" && getContactAvatar(contact).startsWith("http") ? (
                        <img
                          src={getContactAvatar(contact)}
                          alt={contact.name || contact.username}
                          className="w-12 h-12 rounded-full object-cover"
                        />
                      ) : (
                        <div className="w-12 h-12 rounded-full bg-[#00A3FF] flex items-center justify-center text-white font-semibold">
                          {getContactAvatar(contact)}
                        </div>
                      )}
                      {/* Online Status Indicator */}
                      {contact.onlineStatus && (
                        <div className="absolute bottom-0 right-0 w-3 h-3 bg-[#00A3FF] border-2 border-[#141416] rounded-full"></div>
                      )}
                    </div>

                    {/* Contact Info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-1">
                        <p className="font-semibold text-[#FFFFFF] truncate text-sm">
                          {contact.name || contact.username}
                        </p>
                        {/* Time - placeholder for last message time */}
                        <span className="text-xs text-[#FFFFFF] opacity-60 ml-2 flex-shrink-0">
                          {contact.lastMessageTime ? moment(contact.lastMessageTime).format("HH:mm") : ""}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <p className="text-xs text-[#FFFFFF] opacity-60 truncate">
                          {contact.lastMessage || "No messages yet"}
                        </p>
                        {/* Unread Badge */}
                        {contact.unreadCount && contact.unreadCount > 0 && (
                          <span className="ml-2 px-2 py-0.5 bg-[#00A3FF] text-white text-xs font-semibold rounded-full flex-shrink-0">
                            {contact.unreadCount > 99 ? "99+" : contact.unreadCount}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

