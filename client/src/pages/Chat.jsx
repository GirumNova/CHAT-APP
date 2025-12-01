// client/src/pages/Chat.jsx
import React, { useState, useContext } from "react";
import { useNavigate } from "react-router-dom";
import { AuthContext } from "../context/AuthContext";
import NavigationSidebar from "../components/navigation/NavigationSidebar";
import ChatListPanel from "../components/chat/ChatListPanel";
import MainChatWindow from "../components/chat/MainChatWindow";
import InfoPanel from "../components/info/InfoPanel";

export default function Chat() {
  const { user, loading, logout } = useContext(AuthContext);
  const [selectedContact, setSelectedContact] = useState(null);
  const [activeSection, setActiveSection] = useState("chats");
  const [infoPanelOpen, setInfoPanelOpen] = useState(false);
  const navigate = useNavigate();

  if (loading) {
    return (
      <div className="h-screen flex items-center justify-center bg-[#0D0D0F]">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#00A3FF] mx-auto mb-4"></div>
          <p className="text-[#FFFFFF] opacity-60">Loading...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    navigate("/login");
    return null;
  }

  const handleInfoClick = () => {
    setInfoPanelOpen(!infoPanelOpen);
  };

  return (
    <div className="flex h-screen bg-[#0D0D0F] overflow-hidden">
      {/* Column 1 - Navigation Sidebar */}
      <NavigationSidebar 
        activeSection={activeSection}
        onSectionChange={setActiveSection}
      />

      {/* Column 2 - Chat List Panel */}
      <div className="hidden md:block">
        <ChatListPanel
          selectedContact={selectedContact}
          onSelectContact={setSelectedContact}
        />
      </div>

      {/* Column 3 - Main Chat Window */}
      <MainChatWindow 
        selectedContact={selectedContact}
        onInfoClick={handleInfoClick}
      />

      {/* Column 4 - Info Panel (Desktop) */}
      {selectedContact && (
        <div className="hidden lg:block">
          <InfoPanel
            selectedContact={selectedContact}
            isOpen={infoPanelOpen}
            onClose={() => setInfoPanelOpen(false)}
          />
        </div>
      )}

      {/* Mobile: Chat List as Bottom Sheet */}
      {activeSection === "chats" && (
        <div className="md:hidden fixed inset-x-0 bottom-0 top-auto bg-[#141416] border-t border-[rgba(255,255,255,0.08)] z-50 max-h-[60vh] overflow-y-auto">
          <ChatListPanel
            selectedContact={selectedContact}
            onSelectContact={(contact) => {
              setSelectedContact(contact);
              setActiveSection("chat");
            }}
          />
        </div>
      )}

      {/* Mobile: Info Panel as Slide-up Modal */}
      {infoPanelOpen && (
        <div className="lg:hidden">
          <InfoPanel
            selectedContact={selectedContact}
            isOpen={infoPanelOpen}
            onClose={() => setInfoPanelOpen(false)}
          />
        </div>
      )}
    </div>
  );
}
