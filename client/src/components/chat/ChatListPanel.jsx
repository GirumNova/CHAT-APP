// client/src/components/chat/ChatListPanel.jsx
import React, { useState, useEffect, useContext, useRef } from "react";
import { useConversations } from "../../hooks/useConversations";
import { FiSearch, FiX, FiUsers, FiUser } from "react-icons/fi";
import api from "../../api/axios";
import moment from "moment";

export default function ChatListPanel({ selectedContact, onSelectContact, searchInputRef, activeSection }) {
  const { conversations, loading: loadingChats } = useConversations();
  const [contacts, setContacts] = useState([]);
  const [loadingContacts, setLoadingContacts] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [loadingSearch, setLoadingSearch] = useState(false);
  const [searchResults, setSearchResults] = useState([]);
  const searchTimeoutRef = useRef(null);

  // --- 1. Fetch Contacts if needed ---
  useEffect(() => {
    if (activeSection === "contacts") {
      fetchContacts();
    }
  }, [activeSection]);

  const fetchContacts = async () => {
    try {
      setLoadingContacts(true);
      const res = await api.get("/users/contacts");
      setContacts(res.data.contacts || []);
    } catch (err) {
      console.error("Failed to fetch contacts", err);
    } finally {
      setLoadingContacts(false);
    }
  };

  // --- 2. Search Logic ---
  useEffect(() => {
    if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
    if (!searchQuery.trim()) {
      setSearchResults([]);
      return;
    }
    searchTimeoutRef.current = setTimeout(async () => {
      try {
        setLoadingSearch(true);
        const res = await api.get(`/users/search?username=${searchQuery.trim()}`);
        setSearchResults(res.data.data || []);
      } catch (err) {
        setSearchResults([]);
      } finally {
        setLoadingSearch(false);
      }
    }, 400);
    return () => clearTimeout(searchTimeoutRef.current);
  }, [searchQuery]);

  const clearSearch = () => {
    setSearchQuery("");
    setSearchResults([]);
    searchInputRef.current?.focus();
  };

  // --- 3. Filter Data based on Active Tab ---
  // If searching, ignore tabs and show search results
  const isSearching = !!searchQuery.trim();

  let displayList = [];
  let isLoading = false;
  let emptyMessage = "";

  if (isSearching) {
    displayList = searchResults;
    isLoading = loadingSearch;
    emptyMessage = "No users found";
  } else {
    switch (activeSection) {
      case "home": // All conversations (One-on-One + Groups) + Dashboard (optional)
      case "chats": // Only One-on-One
        // Filter out groups for "chats" tab if we had backend support. 
        // Currently treating home/chats roughly same, or we could filter by `isGroup` prop if added later.
        displayList = conversations.filter(c => !c.isGroup); // Assuming future prop
        // Fallback if no isGroup prop yet: show all
        if (displayList.length === 0 && conversations.length > 0) displayList = conversations;

        displayList.sort((a, b) => new Date(b.lastMessageTime) - new Date(a.lastMessageTime));
        isLoading = loadingChats;
        emptyMessage = "No conversations yet";
        break;

      case "groups":
        // Filter ONLY groups
        displayList = conversations.filter(c => c.isGroup);
        isLoading = loadingChats;
        emptyMessage = "No groups joined";
        break;

      case "contacts":
        displayList = contacts;
        // Sort contacts alphabetically
        displayList.sort((a, b) => (a.name || a.username).localeCompare(b.name || b.username));
        isLoading = loadingContacts;
        emptyMessage = "No contacts yet";
        break;

      default:
        displayList = conversations;
    }
  }

  // Helper: Avatar fallback
  const getAvatar = (item) => item.avatar || item.name?.[0]?.toUpperCase() || item.username?.[0]?.toUpperCase() || "?";

  // --- 4. Render Items ---
  const handleItemClick = (item) => {
    // If it's a contact item, normalize it to selectedContact shape
    const contactData = {
      ...item,
      // Ensure we carry over conversationId if it exists in the contact object (depends on backend)
      // or if we clicked a conversation item
      conversationId: item.conversationId || null,
      lastMessage: item.lastMessage || "",
      lastMessageTime: item.lastMessageTime || null,
      unreadCount: item.unreadCount || 0,
    };
    onSelectContact(contactData);
  };

  return (
    <div className="w-full h-full bg-[#282B2E] flex flex-col">
      {/* Search Header */}
      <div className="p-4 border-b border-[#2F3336]">
        <div className="relative">
          <FiSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-[#A0A3A6]" size={18} />
          <input
            ref={searchInputRef}
            type="text"
            placeholder={`Search ${activeSection}...`}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-10 py-2.5 bg-[#2F3336] border border-[#2F3336] rounded-lg text-[#FFFFFF] placeholder-[#A0A3A6] focus:outline-none focus:border-[#00A3FF] focus:ring-1 focus:ring-[#00A3FF] transition-all"
          />
          {searchQuery && (
            <button onClick={clearSearch} className="absolute right-3 top-1/2 transform -translate-y-1/2 text-[#A0A3A6] hover:text-[#FFFFFF]">
              <FiX size={18} />
            </button>
          )}
        </div>
      </div>

      {/* List Content */}
      <div className="flex-1 overflow-y-auto custom-scrollbar">
        {isLoading ? (
          <div className="flex justify-center h-32 items-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#00A3FF]"></div>
          </div>
        ) : displayList.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-32 text-[#A0A3A6] opacity-60">
            {activeSection === "contacts" ? <FiUsers size={24} className="mb-2" /> : <FiUser size={24} className="mb-2" />}
            <span className="text-sm">{emptyMessage}</span>
          </div>
        ) : (
          <div className="p-2">
            {displayList.map((item) => {
              const isSelected = selectedContact?._id === item._id;
              const avatar = getAvatar(item);
              const isUrl = typeof avatar === "string" && avatar.startsWith("http");

              return (
                <button
                  key={item._id}
                  onClick={() => handleItemClick(item)}
                  className={`
                    w-full p-3 rounded-lg mb-1 text-left transition-all group
                    ${isSelected
                      ? "bg-[#34383C] border border-[#00A3FF]"
                      : "hover:bg-[#34383C] border border-transparent"
                    }
                  `}
                >
                  <div className="flex items-center gap-3">
                    {/* Avatar */}
                    <div className="relative flex-shrink-0">
                      {isUrl ? (
                        <img src={avatar} alt={item.name} className="w-12 h-12 rounded-full object-cover" />
                      ) : (
                        <div className="w-12 h-12 rounded-full bg-[#00A3FF] flex items-center justify-center text-white font-semibold flex-shrink-0">
                          {avatar}
                        </div>
                      )}

                      {/* Online Status (Only for 1-on-1 users/contacts) */}
                      {!item.isGroup && item.onlineStatus && (
                        <div className="absolute bottom-0 right-0 w-3 h-3 bg-[#00A3FF] border-2 border-[#2F3336] rounded-full"></div>
                      )}
                    </div>

                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between mb-0.5 items-center">
                        <p className={`font-semibold text-sm truncate ${isSelected ? "text-[#FFFFFF]" : "text-[#FFFFFF]"}`}>
                          {item.name || item.username}
                        </p>
                        {/* Time (Only if conversation data exists) */}
                        {item.lastMessageTime && (
                          <span className="text-xs text-[#A0A3A6] flex-shrink-0 ml-2">
                            {moment(item.lastMessageTime).format("HH:mm")}
                          </span>
                        )}
                      </div>

                      <div className="flex justify-between items-center">
                        {/* Subtext: Last Message OR Username */}
                        <p className="text-xs text-[#A0A3A6] truncate pr-2">
                          {activeSection === "contacts" && !item.lastMessage
                            ? `@${item.username}`
                            : (item.lastMessage || (activeSection === "groups" ? "Group Chat" : "Start a conversation"))
                          }
                        </p>

                        {/* Unread Count */}
                        {!!item.unreadCount && (
                          <span className="flex-shrink-0 px-1.5 py-0.5 bg-[#00A3FF] text-white text-[10px] font-bold rounded-full min-w-[18px] text-center">
                            {item.unreadCount}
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
