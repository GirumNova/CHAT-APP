// client/src/components/sidebar/LeftSidebar.jsx
import React, { useState, useEffect, useContext, useRef } from "react";
import { AuthContext } from "../../context/AuthContext";
import api from "../../api/axios";
import { getSocket } from "../../api/socket";
import { FiSearch, FiX, FiMenu, FiX as FiClose } from "react-icons/fi";

export default function LeftSidebar({ selectedContact, onSelectContact }) {
  const { user, socket } = useContext(AuthContext);
  const [contacts, setContacts] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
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

  // Filter contacts based on search query (exclude blocked users)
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
    // Fallback to first letter of name
    return contact.name?.[0]?.toUpperCase() || contact.username?.[0]?.toUpperCase() || "?";
  };

  // Handle contact selection
  const handleContactClick = (contact) => {
    onSelectContact(contact);
    setIsMobileMenuOpen(false); // Close mobile menu on selection
  };

  // Clear search
  const clearSearch = () => {
    setSearchQuery("");
    searchInputRef.current?.focus();
  };

  return (
    <>
      {/* Mobile Menu Button */}
      <button
        onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
        className="lg:hidden fixed top-4 left-4 z-50 p-2 bg-[#16213e] border border-[#27272a] rounded-lg text-[#e4e4e7] hover:bg-[#2a2a3e] transition-colors"
        aria-label="Toggle menu"
      >
        {isMobileMenuOpen ? <FiClose size={20} /> : <FiMenu size={20} />}
      </button>

      {/* Sidebar */}
      <aside
        className={`
          fixed lg:static inset-y-0 left-0 z-40
          w-80 bg-[#1a1a2e] border-r border-[#27272a]
          flex flex-col
          transform transition-transform duration-300 ease-in-out
          ${isMobileMenuOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}
        `}
      >
        {/* Header */}
        <div className="p-4 border-b border-[#27272a]">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-gradient">CONVO</h2>
            {user && (
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-gradient-to-r from-[#6366f1] to-[#8b5cf6] flex items-center justify-center text-white text-sm font-semibold">
                  {user.name?.[0]?.toUpperCase() || user.username?.[0]?.toUpperCase() || "U"}
                </div>
              </div>
            )}
          </div>

          {/* Search Bar */}
          <div className="relative">
            <FiSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-[#71717a]" size={18} />
            <input
              ref={searchInputRef}
              type="text"
              placeholder="Search contacts..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-10 py-2 bg-[#16213e] border border-[#27272a] rounded-lg text-[#e4e4e7] placeholder-[#71717a] focus:outline-none focus:ring-2 focus:ring-[#6366f1] focus:border-transparent transition-all"
            />
            {searchQuery && (
              <button
                onClick={clearSearch}
                className="absolute right-3 top-1/2 transform -translate-y-1/2 text-[#71717a] hover:text-[#e4e4e7] transition-colors"
                aria-label="Clear search"
              >
                <FiX size={18} />
              </button>
            )}
          </div>
        </div>

        {/* Contacts List */}
        <div className="flex-1 overflow-y-auto">
          {loading ? (
            <div className="flex items-center justify-center h-32">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#6366f1]"></div>
            </div>
          ) : filteredContacts.length === 0 ? (
            <div className="p-4 text-center text-[#71717a]">
              {searchQuery ? "No contacts found" : "No contacts yet. Search for users to add friends!"}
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
                      w-full p-3 rounded-lg mb-2 text-left transition-all
                      ${isSelected
                        ? "bg-gradient-to-r from-[#6366f1]/20 to-[#8b5cf6]/20 border border-[#6366f1]/50"
                        : "hover:bg-[#2a2a3e]"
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
                          <div className="w-12 h-12 rounded-full bg-gradient-to-r from-[#6366f1] to-[#8b5cf6] flex items-center justify-center text-white font-semibold">
                            {getContactAvatar(contact)}
                          </div>
                        )}
                        {/* Online Status Indicator */}
                        {contact.onlineStatus && (
                          <div className="absolute bottom-0 right-0 w-3 h-3 bg-[#10b981] border-2 border-[#1a1a2e] rounded-full"></div>
                        )}
                      </div>

                      {/* Contact Info */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <p className="font-medium text-[#e4e4e7] truncate">
                            {contact.name || contact.username}
                          </p>
                        </div>
                        <p className="text-sm text-[#71717a] truncate">
                          @{contact.username}
                        </p>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </aside>

      {/* Mobile Overlay */}
      {isMobileMenuOpen && (
        <div
          className="lg:hidden fixed inset-0 bg-black/50 z-30"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}
    </>
  );
}

