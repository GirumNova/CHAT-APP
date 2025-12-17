// client/src/pages/Chat.jsx
import React, { useState, useContext, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { AuthContext } from "../context/AuthContext";
import NavigationSidebar from "../components/navigation/NavigationSidebar";
import ChatListPanel from "../components/chat/ChatListPanel";
import MainChatWindow from "../components/chat/MainChatWindow";
import InfoPanel from "../components/info/InfoPanel";
import CallWindow from "../components/call/CallWindow";
import { useWebRTC } from "../hooks/useWebRTC";
import { FiPhone, FiVideo } from "react-icons/fi"; // for passing down or usage

export default function Chat() {
  const { user, loading, logout } = useContext(AuthContext);
  const [selectedContact, setSelectedContact] = useState(null);
  const [activeSection, setActiveSection] = useState("chats");
  const [infoPanelOpen, setInfoPanelOpen] = useState(false);
  const searchInputRef = useRef(null); // <-- lift ref here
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
  // Called from MainChatWindow
  const clearSearchFromChat = () => {
    if (searchInputRef.current) {
      searchInputRef.current.value = "";
      searchInputRef.current.focus();
      searchInputRef.current.dispatchEvent(new Event("input", { bubbles: true }));
    }
  };

  const handleInfoClick = () => {
    setInfoPanelOpen(!infoPanelOpen);
  };

  // --- WebRTC Hook ---
  const {
    startCall,
    acceptCall,
    endCall,
    localStream,
    remoteStream,
    incomingCall,
    callStatus,
    isVideoEnabled,
    isAudioEnabled,
    toggleVideo,
    toggleAudio
  } = useWebRTC(user, selectedContact);

  // Determine who we are talking to for the UI label
  // If incoming, use their ID to find name? Or just use "Unknown" for now or fetch.
  // We can pass the `incomingCall.fromUserId` to find it in `ChatListPanel` list theoretically, 
  // but for now let's just use "Incoming Caller" or `selectedContact.name` if it matches.
  // Actually, for cleaner UI, useWebRTC is bound to `selectedContact` only for *outgoing*.
  // For incoming, we might be on a diff tab.
  // Let's rely on the call window to show generic info or match known contacts later.

  const activeCallContactName = incomingCall ? "Incoming Call..." : selectedContact?.name || selectedContact?.username;

  return (
    <div className="flex h-screen bg-[#1C1E21] overflow-hidden">

      {/* Call Window Overlay */}
      <CallWindow
        localStream={localStream}
        remoteStream={remoteStream}
        callStatus={callStatus}
        isVideoEnabled={isVideoEnabled}
        isAudioEnabled={isAudioEnabled}
        toggleVideo={toggleVideo}
        toggleAudio={toggleAudio}
        endCall={endCall}
        incomingCall={incomingCall}
        acceptCall={acceptCall}
        contactName={activeCallContactName}
      />

      {/* Column 1 - Navigation Sidebar */}
      <NavigationSidebar
        activeSection={activeSection}
        onSectionChange={setActiveSection}
      />

      {/* Column 2 - Chat List Panel  border-border-color with 'border-color': '#2F3336'*/}
      <div className="hidden md:block w-80 flex-shrink-0 border-r border-[#2F3336]">
        <ChatListPanel
          selectedContact={selectedContact}
          onSelectContact={setSelectedContact}
          searchInputRef={searchInputRef}
          activeSection={activeSection}
        />
      </div>

      {/* Column 3 - Main Chat Window */}
      <div className="flex-1 min-w-0 min-h-0">
        <MainChatWindow
          selectedContact={selectedContact}
          setSelectedContact={setSelectedContact}
          onInfoClick={handleInfoClick}
          clearSearchFromChat={clearSearchFromChat}
          onStartCall={startCall} // <--- Pass down
        />
      </div>

      {/* Column 4 - Info Panel (Desktop) border-border-color with 'border-color': '#2F3336' */}
      {selectedContact && (
        <div className={`hidden lg:block w-80 flex-shrink-0 border-l border-[#2F3336] transition-all duration-300 ${infoPanelOpen ? 'mr-0' : '-mr-80'}`}>
          <InfoPanel
            selectedContact={selectedContact}
            isOpen={infoPanelOpen}
            onClose={() => setInfoPanelOpen(false)}
          />
        </div>
      )}

      {/* Mobile: Chat List as Bottom Sheet */}
      {activeSection === "chats" && (
        <div className="md:hidden fixed inset-x-0 bottom-0 top-auto bg-[#2F3336] border-t border-[rgba(255,255,255,0.08)] z-50 max-h-[60vh] overflow-y-auto">
          <ChatListPanel
            selectedContact={selectedContact}
            onSelectContact={(contact) => {
              setSelectedContact(contact);
              setActiveSection("chat");
            }}
            searchInputRef={searchInputRef}
            activeSection={activeSection}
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
