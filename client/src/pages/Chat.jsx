import React, { useContext } from "react";
import { AuthContext } from "../context/AuthContext";
import LeftSidebar from "../components/sidebar/LeftSidebar";
import ChatArea from "../components/chat/ChatArea";
import RightSidebar from "../components/profile/RightSidebar";

export default function Chat() {
  const { user, loading } = useContext(AuthContext);

  if (loading) return <div className="h-screen flex items-center justify-center">Loading...</div>;

  if (!user) return <div>Unauthorized</div>; // could redirect to login

  return (
    <div className="flex h-screen bg-gray-100">
      <LeftSidebar />
      <ChatArea />
      <RightSidebar />
    </div>
  );
}
