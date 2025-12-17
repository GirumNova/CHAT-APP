// client/src/components/chat/MainChatWindow.jsx
import React, { useState, useRef, useEffect } from "react";
import { useChat } from "../../hooks/useChat";
import { useSocket } from "../../hooks/useSocket";
import moment from "moment";
import { FiSend, FiInfo, FiMessageCircle, FiX, FiPhone, FiVideo } from "react-icons/fi";

export default function MainChatWindow({ selectedContact, onInfoClick, onClearSearch, setSelectedContact, onStartCall }) {
  const { user } = useSocket();
  const { messages, sendMessage, sendTyping, typingUsers } = useChat(selectedContact);
  const [newMessage, setNewMessage] = useState("");
  const messagesEndRef = useRef(null);
  const scrollContainerRef = useRef(null);
  const isNearBottomRef = useRef(true);

  // Track scroll position
  const handleScroll = () => {
    if (!scrollContainerRef.current) return;
    const { scrollTop, scrollHeight, clientHeight } = scrollContainerRef.current;
    const distanceFromBottom = scrollHeight - scrollTop - clientHeight;
    isNearBottomRef.current = distanceFromBottom < 100;
  };

  // Smart Auto-scroll
  useEffect(() => {
    const lastMessage = messages[messages.length - 1];
    const isMyMessage = lastMessage?.senderId === user?._id;

    if (isMyMessage || isNearBottomRef.current) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, user]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !selectedContact) return;

    const content = newMessage.trim();
    setNewMessage("");

    try {
      const convId = await sendMessage(content, selectedContact.conversationId);
      // If new conversation started, update parent state
      if (convId && convId !== selectedContact.conversationId) {
        setSelectedContact(prev => ({ ...prev, conversationId: convId }));
      }
    } catch (e) {
      console.error("Send failed", e);
    }
  };

  const handleKeyDown = () => {
    sendTyping(true);
  };

  /*
    
        // App Backgrounds 
        'bg-primary': '#1C1E21',     // Whole app background
        'bg-secondary': '#282B2E',   // Panels, chat list, inputs
        'bg-tertiary': '#2F3336',    // Headers, toolbars
        'bg-hover': '#34383C',       // Hover states

        // Text 
        'text-primary': '#FFFFFF',  // Main content
        'text-secondary': '#D1D5DB',// Secondary text
        'text-muted': '#A0A3A6',    // Timestamps, placeholders

        // Accent
        'accent-primary': '#00A3FF', // Send button, links, focus
        'accent-hover': '#0090E6',
        'accent-secondary': '#4DAEFF',

         Borders 
        'border-color': '#2F3336',
      
  */

  if (!selectedContact) {
    return (
      <div className="h-full flex flex-col items-center justify-center bg-[#1C1E21] p-4">
        <div className="text-center text-[#A0A3A6] opacity-60">Select a conversation</div>
      </div>
    );
  }

  return (
    <div className="h-full min-h-0 flex flex-col bg-[#1C1E21]">
      <div className="flex items-center justify-between p-4 border-b border-[#2F3336]">
        <div className="text-[#FFFFFF] font-semibold text-lg">
          {selectedContact.name || selectedContact.username}
        </div>
        <div className="flex gap-4">
          <button onClick={() => onStartCall(false)} className="text-[#A0A3A6] hover:text-[#FFFFFF]" title="Voice Call"><FiPhone size={20} /></button>
          <button onClick={() => onStartCall(true)} className="text-[#A0A3A6] hover:text-[#FFFFFF]" title="Video Call"><FiVideo size={20} /></button>
          <div className="w-px h-6 bg-[#2F3336] mx-1"></div>
          <button onClick={onClearSearch} className="text-[#A0A3A6] hover:text-[#FFFFFF]"><FiX size={20} /></button>
          <button onClick={onInfoClick} className="text-[#A0A3A6] hover:text-[#FFFFFF]"><FiInfo size={20} /></button>
        </div>
      </div>

      <div
        ref={scrollContainerRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto px-4 py-2 custom-scrollbar"
      >
        {messages.map((msg) => (
          <div key={msg._id} className={`flex my-1 ${msg.senderId === user?._id ? "justify-end" : "justify-start"} `}> {/* ml-auto mr-auto  ${msg.senderId === user?._id ? "ml-auto" : "mr-auto"}*/}
            <div className={`p-2 rounded-md max-w-[70%] ${msg.senderId === user?._id ? "bg-[#00A3FF] text-white" : "bg-[#34383C] text-[#FFFFFF]"}`}>
              <div>{msg.content}</div>
              <div className="text-xs text-[#A0A3A6] mt-1 flex justify-end gap-1">
                {moment(msg.timestamp).format("HH:mm")}
                {msg.senderId === user?._id && (
                  <span>{msg.status === 'read' ? '✓✓' : msg.status === 'delivered' ? '✓✓' : '✓'}</span>
                )}
              </div>
            </div>
          </div>
        ))}
        {typingUsers.length > 0 && <div className="text-[#A0A3A6] text-sm p-2 italic">Typing...</div>}
        <div ref={messagesEndRef} />
      </div>

      <form onSubmit={handleSend} className="p-4 border-t border-[#2F3336] flex gap-2 items-end">
        <textarea
          value={newMessage}
          onChange={(e) => {
            setNewMessage(e.target.value);
            e.target.style.height = 'auto';
            e.target.style.height = e.target.scrollHeight + 'px';
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              handleSend(e);
            }
            handleKeyDown();
          }}
          placeholder="Type a message..."
          rows={1}
          className="flex-1 bg-[#2F3336] text-[#FFFFFF] p-3 rounded-lg focus:outline-none resize-none overflow-hidden max-h-32"
          style={{ minHeight: '44px' }}
        />
        <button type="submit" className="bg-[#00A3FF] text-white p-3 rounded-lg hover:bg-[#0090E6] transition-colors h-[44px] flex items-center justify-center"><FiSend size={20} /></button>
      </form>
    </div>
  );
}
