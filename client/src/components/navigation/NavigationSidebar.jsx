// client/src/components/navigation/NavigationSidebar.jsx
import React, { useContext } from "react";
import { useNavigate } from "react-router-dom";
import { FiHome, FiMessageCircle, FiUsers, FiUsers as FiGroups, FiSettings } from "react-icons/fi";
import { AuthContext } from "../../context/AuthContext";

export default function NavigationSidebar({ activeSection, onSectionChange }) {
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();

  const navItems = [
    { id: "home", icon: FiHome, label: "Home" },
    { id: "chats", icon: FiMessageCircle, label: "Chats" },
    { id: "contacts", icon: FiUsers, label: "Contacts" },
    { id: "groups", icon: FiGroups, label: "Groups" },
    { id: "settings", icon: FiSettings, label: "Settings" },
  ];

  const handleItemClick = (itemId) => {
    if (itemId === "settings") {
      navigate("/edit-profile");
    } else {
      onSectionChange(itemId);
    }
  };

  const getContactAvatar = () => {
    if (user?.avatar) return user.avatar;
    return user?.name?.[0]?.toUpperCase() || user?.username?.[0]?.toUpperCase() || "U";
  };

  return (
    <div className="w-[90px] bg-[#111113] flex flex-col items-center py-4 border-r border-[rgba(255,255,255,0.08)]">
      {/* Logo */}
      <div className="mb-8">
        <div className="w-12 h-12 rounded-lg bg-[#00A3FF] flex items-center justify-center">
          <span className="text-white font-bold text-xl">N</span>
        </div>
      </div>

      {/* Navigation Items */}
      <div className="flex-1 flex flex-col gap-2 w-full">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeSection === item.id;
          
          return (
            <button
              key={item.id}
              onClick={() => handleItemClick(item.id)}
              className={`
                relative w-full flex flex-col items-center justify-center py-3
                transition-all duration-200
                ${isActive 
                  ? "text-[#00A3FF]" 
                  : "text-[#FFFFFF] opacity-80 hover:opacity-100"
                }
                hover:bg-[rgba(255,255,255,0.08)]
                group
              `}
              aria-label={item.label}
            >
              {/* Active indicator - blue left border */}
              {isActive && (
                <div className="absolute left-0 top-0 bottom-0 w-1 bg-[#00A3FF] rounded-r"></div>
              )}
              
              <Icon 
                size={24} 
                className={`
                  transition-all duration-200
                  ${isActive ? "scale-110" : "group-hover:scale-105"}
                `}
              />
              <span className="text-xs mt-1 font-medium">{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* User Avatar at Bottom */}
      <div className="mt-auto">
        {typeof getContactAvatar() === "string" && getContactAvatar().startsWith("http") ? (
          <img
            src={getContactAvatar()}
            alt={user?.name || user?.username}
            className="w-12 h-12 rounded-full object-cover border-2 border-[rgba(255,255,255,0.08)] hover:border-[#00A3FF] transition-colors cursor-pointer"
          />
        ) : (
          <div className="w-12 h-12 rounded-full bg-[#00A3FF] flex items-center justify-center text-white font-semibold text-lg border-2 border-[rgba(255,255,255,0.08)] hover:border-[#00A3FF] transition-colors cursor-pointer">
            {getContactAvatar()}
          </div>
        )}
      </div>
    </div>
  );
}

