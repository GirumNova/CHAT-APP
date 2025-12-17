// client/src/components/info/InfoPanel.jsx
import React, { useState, useEffect, useContext } from "react";
import { AuthContext } from "../../context/AuthContext";
import api from "../../api/axios";
import { FiX, FiUser, FiMail, FiTrash2, FiSlash, FiImage } from "react-icons/fi";

export default function InfoPanel({ selectedContact, isOpen, onClose }) {
  const { user } = useContext(AuthContext);
  const [sharedFiles, setSharedFiles] = useState([]);
  const [loading, setLoading] = useState(false);

  // Fetch shared files when contact is selected
  useEffect(() => {
    if (selectedContact && isOpen) {
      fetchSharedFiles();
    } else {
      setSharedFiles([]);
    }
  }, [selectedContact, isOpen]);

  const fetchSharedFiles = async () => {
    if (!selectedContact) return;

    try {
      setLoading(true);
      // Filter messages with file type
      const res = await api.get(`/messages/${selectedContact._id}`);
      const files = (res.data || []).filter((msg) => msg.type === "file" || msg.type === "image");
      setSharedFiles(files);
    } catch (err) {
      console.error("Error fetching shared files:", err);
      setSharedFiles([]);
    } finally {
      setLoading(false);
    }
  };

  // Get contact avatar
  const getContactAvatar = (contact) => {
    if (contact?.avatar) return contact.avatar;
    return contact?.name?.[0]?.toUpperCase() || contact?.username?.[0]?.toUpperCase() || "?";
  };

  // Format file size
  const formatFileSize = (bytes) => {
    if (!bytes) return "Unknown size";
    if (bytes < 1024) return bytes + " B";
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
    return (bytes / (1024 * 1024)).toFixed(1) + " MB";
  };

  // Handle actions
  const handleBlock = () => {
    // TODO: Implement block functionality
    console.log("Block user:", selectedContact._id);
  };

  const handleClearChat = () => {
    // TODO: Implement clear chat functionality
    console.log("Clear chat with:", selectedContact._id);
  };

  const handleDeleteChat = () => {
    // TODO: Implement delete chat functionality
    console.log("Delete chat with:", selectedContact._id);
  };

  if (!selectedContact) {
    return null;
  }

  /*
    
    App Backgrounds 
      'bg-primary': '#1C1E21',     // Whole app background
      'bg-secondary': '#282B2E',   // Panels, chat list, inputs
      'bg-tertiary': '#2F3336',    // Headers, toolbars
      'bg-hover': '#34383C',       // Hover states

    Text 
      'text-primary': '#FFFFFF',  // Main content
      'text-secondary': '#D1D5DB',// Secondary text
      'text-muted': '#A0A3A6',    // Timestamps, placeholders

    Accent 
      'accent-primary': '#00A3FF', // Send button, links, focus
      'accent-hover': '#0090E6',
      'accent-secondary': '#4DAEFF',

    STATUS 
      'status-online': '#10b981',
      'status-danger': '#ef4444',

    BORDERS 
      'border-color': '#2F3336',
  */
  return (
    <>
      {/* Overlay for mobile */}
      {isOpen && (
        <div
          className="lg:hidden fixed inset-0 bg-black/50 z-40"
          onClick={onClose}
        />
      )}

      {/* Panel */}
      <aside
        className={`
          fixed lg:static inset-y-0 right-0 z-50
          w-full h-full bg-[#282B2E] border-l border-[#2F3336]
          flex flex-col
          transition-transform duration-300 ease-in-out
          ${isOpen ? "translate-x-0" : "translate-x-full"}
        `}
      >
        {/* Header */}
        <div className="p-4 border-b border-[#2F3336] flex items-center justify-between">
          <h3 className="text-lg font-semibold text-[#FFFFFF]">Contact Info</h3>
          <button
            onClick={onClose}
            className="lg:hidden p-2 text-[#FFFFFF] opacity-60 hover:opacity-100 hover:bg-[#2F3336] rounded-lg transition-all duration-200"
            aria-label="Close panel"
          >
            <FiX size={20} />
          </button>
        </div>

        {/* Profile Section */}
        <div className="p-6 border-b border-[#2F3336]">
          <div className="flex flex-col items-center text-center">
            {/* Avatar */}
            {typeof getContactAvatar(selectedContact) === "string" &&
              getContactAvatar(selectedContact).startsWith("http") ? (
              <img
                src={getContactAvatar(selectedContact)}
                alt={selectedContact.name || selectedContact.username}
                className="w-24 h-24 rounded-full object-cover mb-4 border-2 border-[#FFFFFF]"
              />
            ) : (
              <div className="w-24 h-24 rounded-full bg-[#FFFFFF] flex items-center justify-center text-white text-3xl font-semibold mb-4 border-2 border-[#FFFFFF]">
                {getContactAvatar(selectedContact)}
              </div>
            )}

            {/* Name */}
            <h3 className="text-xl font-semibold text-[#FFFFFF] mb-1">
              {selectedContact.name || selectedContact.username}
            </h3>
            <p className="text-sm text-[#FFFFFF] mb-4">@{selectedContact.username}</p>

            {/* Online Status */}
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#2F3336] border border-[#FFFFFF]">
              <span
                className={`w-2 h-2 rounded-full ${selectedContact.onlineStatus ? "bg-[#FFFFFF]" : "bg-[#FFFFFF] opacity-40"
                  }`}
              ></span>
              <span className="text-xs text-[#FFFFFF]">
                {selectedContact.onlineStatus ? "Online" : "Offline"}
              </span>
            </div>
          </div>
        </div>

        {/* Bio Section */}
        {selectedContact.bio && (
          <div className="p-4 border-b border-[#2F3336]">
            <h4 className="text-xs font-semibold text-[#FFFFFF] mb-2 uppercase tracking-wide">Bio</h4>
            <p className="text-sm text-[#FFFFFF]">{selectedContact.bio}</p>
          </div>
        )}

        {/* Contact Info */}
        <div className="p-4 border-b border-[#2F3336]">
          <h4 className="text-xs font-semibold text-[#FFFFFF] mb-3 uppercase tracking-wide">Contact Information</h4>
          <div className="space-y-2">
            <div className="flex items-center gap-3 text-sm text-[#FFFFFF]">
              <FiMail size={16} className="text-[#FFFFFF]" />
              <span>{selectedContact.email || "Email not available"}</span>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="p-4 border-b border-[#2F3336]">
          <h4 className="text-xs font-semibold text-[#FFFFFF] mb-3 uppercase tracking-wide">Actions</h4>
          <div className="space-y-2">
            <button
              onClick={handleBlock}
              className="w-full flex items-center gap-3 px-4 py-2.5 bg-[#2F3336] hover:bg-[#2F3336] rounded-lg text-[#FFFFFF] transition-all duration-200 text-sm"
            >
              <FiSlash size={18} />
              <span>Block User</span>
            </button>
            <button
              onClick={handleClearChat}
              className="w-full flex items-center gap-3 px-4 py-2.5 bg-[#2F3336] hover:bg-[#2F3336] rounded-lg text-[#FFFFFF] transition-all duration-200 text-sm"
            >
              <FiTrash2 size={18} />
              <span>Clear Chat</span>
            </button>
            <button
              onClick={handleDeleteChat}
              className="w-full flex items-center gap-3 px-4 py-2.5 bg-red-500/20 hover:bg-red-500/30 border border-red-500/50 rounded-lg text-red-400 transition-all duration-200 text-sm"
            >
              <FiTrash2 size={18} />
              <span>Delete Chat</span>
            </button>
          </div>
        </div>

        {/* Shared Media */}
        <div className="flex-1 overflow-y-auto p-4 custom-scrollbar">
          <h4 className="text-xs font-semibold text-[#FFFFFF] mb-3 uppercase tracking-wide">Shared Media</h4>
          {loading ? (
            <div className="flex items-center justify-center h-32">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-[#FFFFFF]"></div>
            </div>
          ) : sharedFiles.length === 0 ? (
            <div className="text-center text-[#FFFFFF] text-sm py-8">
              No shared media yet
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-2">
              {sharedFiles.map((file, index) => (
                <div
                  key={file._id || index}
                  className="aspect-square bg-[#2F3336] border border-[#2F3336] rounded-lg hover:bg-[#2F3336] transition-all duration-200 cursor-pointer overflow-hidden"
                >
                  {file.type === "image" ? (
                    <img
                      src={file.content}
                      alt="Shared image"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <FiImage size={24} className="text-[#FFFFFF] opacity-40" />
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </aside>
    </>
  );
}

