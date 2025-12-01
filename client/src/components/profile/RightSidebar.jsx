// client/src/components/profile/RightSidebar.jsx
import React, { useState, useEffect, useContext } from "react";
import { AuthContext } from "../../context/AuthContext";
import api from "../../api/axios";
import { FiChevronRight, FiChevronLeft, FiUser, FiMail, FiCalendar } from "react-icons/fi";

export default function RightSidebar({ selectedContact }) {
  const { user } = useContext(AuthContext);
  const [isOpen, setIsOpen] = useState(true);
  const [sharedFiles, setSharedFiles] = useState([]);
  const [loading, setLoading] = useState(false);

  // Fetch shared files when contact is selected
  useEffect(() => {
    if (selectedContact) {
      fetchSharedFiles();
    } else {
      setSharedFiles([]);
    }
  }, [selectedContact]);

  const fetchSharedFiles = async () => {
    if (!selectedContact) return;

    try {
      setLoading(true);
      // This endpoint would need to be implemented in the backend
      // For now, we'll filter messages with file type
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

  // If no contact is selected, don't show sidebar
  if (!selectedContact) {
    return null;
  }

  return (
    <>
      {/* Toggle Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`
          fixed right-4 top-1/2 transform -translate-y-1/2 z-30
          p-2 bg-[#1a1a2e] border border-[#27272a] rounded-lg
          text-[#e4e4e7] hover:bg-[#2a2a3e] transition-all
          ${!isOpen ? "translate-x-0" : "translate-x-80"}
        `}
        aria-label={isOpen ? "Close sidebar" : "Open sidebar"}
      >
        {isOpen ? <FiChevronRight size={20} /> : <FiChevronLeft size={20} />}
      </button>

      {/* Sidebar */}
      <aside
        className={`
          w-80 bg-[#1a1a2e] border-l border-[#27272a]
          flex flex-col
          transition-transform duration-300 ease-in-out
          ${isOpen ? "translate-x-0" : "translate-x-full"}
        `}
      >
        {/* Profile Header */}
        <div className="p-6 border-b border-[#27272a]">
          <div className="flex flex-col items-center text-center">
            {/* Avatar */}
            {typeof getContactAvatar(selectedContact) === "string" &&
            getContactAvatar(selectedContact).startsWith("http") ? (
              <img
                src={getContactAvatar(selectedContact)}
                alt={selectedContact.name || selectedContact.username}
                className="w-24 h-24 rounded-full object-cover mb-4 border-2 border-[#6366f1]"
              />
            ) : (
              <div className="w-24 h-24 rounded-full bg-gradient-to-r from-[#6366f1] to-[#8b5cf6] flex items-center justify-center text-white text-3xl font-semibold mb-4 border-2 border-[#6366f1]">
                {getContactAvatar(selectedContact)}
              </div>
            )}

            {/* Name */}
            <h3 className="text-xl font-semibold text-[#e4e4e7] mb-1">
              {selectedContact.name || selectedContact.username}
            </h3>
            <p className="text-sm text-[#71717a] mb-4">@{selectedContact.username}</p>

            {/* Online Status */}
            <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-[#16213e] border border-[#27272a]">
              <span
                className={`w-2 h-2 rounded-full ${
                  selectedContact.onlineStatus ? "bg-[#10b981]" : "bg-[#71717a]"
                }`}
              ></span>
              <span className="text-xs text-[#a1a1aa]">
                {selectedContact.onlineStatus ? "Online" : "Offline"}
              </span>
            </div>
          </div>
        </div>

        {/* Profile Info */}
        <div className="p-4 border-b border-[#27272a]">
          <h4 className="text-sm font-semibold text-[#e4e4e7] mb-3">Profile Information</h4>
          <div className="space-y-3">
            {selectedContact.bio && (
              <div>
                <p className="text-xs text-[#71717a] mb-1">Bio</p>
                <p className="text-sm text-[#e4e4e7]">{selectedContact.bio}</p>
              </div>
            )}
            <div className="flex items-center gap-2 text-sm text-[#a1a1aa]">
              <FiMail size={16} />
              <span>{selectedContact.email || "Email not available"}</span>
            </div>
          </div>
        </div>

        {/* Shared Files */}
        <div className="flex-1 overflow-y-auto p-4">
          <h4 className="text-sm font-semibold text-[#e4e4e7] mb-3">Shared Files</h4>
          {loading ? (
            <div className="flex items-center justify-center h-32">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-[#6366f1]"></div>
            </div>
          ) : sharedFiles.length === 0 ? (
            <div className="text-center text-[#71717a] text-sm py-8">
              No shared files yet
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              {sharedFiles.map((file, index) => (
                <div
                  key={file._id || index}
                  className="p-2 bg-[#16213e] border border-[#27272a] rounded-lg hover:bg-[#2a2a3e] transition-colors cursor-pointer"
                >
                  {file.type === "image" ? (
                    <img
                      src={file.content}
                      alt="Shared image"
                      className="w-full h-20 object-cover rounded mb-1"
                    />
                  ) : (
                    <div className="w-full h-20 bg-[#27272a] rounded mb-1 flex items-center justify-center">
                      <FiUser size={24} className="text-[#71717a]" />
                    </div>
                  )}
                  <p className="text-xs text-[#71717a] truncate">
                    {file.fileName || "File"}
                  </p>
                  {file.fileSize && (
                    <p className="text-xs text-[#71717a]">
                      {formatFileSize(file.fileSize)}
                    </p>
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

