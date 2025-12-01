// client/src/pages/EditProfilePage.jsx
import React, { useState, useContext, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { AuthContext } from "../context/AuthContext";
import api from "../api/axios";
import { FiArrowLeft, FiUpload, FiTrash2, FiCheck } from "react-icons/fi";


export default function EditProfilePage() {
  const { user, fetchUser } = useContext(AuthContext);
  const navigate = useNavigate();

  // Form states
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [bio, setBio] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Avatar states
  const [avatars, setAvatars] = useState([]);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [loadingAvatars, setLoadingAvatars] = useState(true);

  // Initialize form with user data
  useEffect(() => {
    if (user) {
      setName(user.name || "");
      setUsername(user.username || "");
      setBio(user.profile?.bio || "");
      fetchAvatars();
    }
  }, [user]);

  // Fetch user's avatars
  const fetchAvatars = async () => {
    try {
      setLoadingAvatars(true);
      const res = await api.get("/avatars");
      setAvatars(res.data.avatars || []);
    } catch (err) {
      console.error("Error fetching avatars:", err);
      setError("Failed to load avatars");
    } finally {
      setLoadingAvatars(false);
    }
  };

  // Handle profile updates
  const handleUpdateName = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    try {
      setLoading(true);
      await api.put("/users/me/name", { name });
      setSuccess("Name updated successfully");
      await fetchUser();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update name");
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateUsername = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    try {
      setLoading(true);
      await api.put("/users/me/username", { username });
      setSuccess("Username updated successfully");
      await fetchUser();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update username");
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateBio = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    try {
      setLoading(true);
      await api.put("/users/me/bio", { bio });
      setSuccess("Bio updated successfully");
      await fetchUser();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update bio");
    } finally {
      setLoading(false);
    }
  };

  // Handle avatar upload
  const handleAvatarUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith("image/")) {
      setError("Please select an image file");
      return;
    }

    // Validate file size (5MB max)
    if (file.size > 5 * 1024 * 1024) {
      setError("Image size must be less than 5MB");
      return;
    }

    const formData = new FormData();
    formData.append("avatar", file);

    try {
      setUploadingAvatar(true);
      setError("");
      await api.post("/avatars/upload", formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });
      setSuccess("Avatar uploaded successfully");
      await fetchAvatars();
      await fetchUser();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to upload avatar");
    } finally {
      setUploadingAvatar(false);
      e.target.value = "";
    }
  };

  // Handle avatar switch
  const handleSwitchAvatar = async (avatarId) => {
    try {
      setError("");
      await api.put("/avatars/switch", { avatarId });
      setSuccess("Avatar switched successfully");
      await fetchAvatars();
      await fetchUser();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to switch avatar");
    }
  };

  // Handle avatar deletion
  const handleDeleteAvatar = async (avatarId) => {
    if (!window.confirm("Are you sure you want to delete this avatar?")) {
      return;
    }

    try {
      setError("");
      await api.delete(`/avatars/${avatarId}`);
      setSuccess("Avatar deleted successfully");
      await fetchAvatars();
      await fetchUser();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to delete avatar");
    }
  };

  // Get current avatar URL
  const getCurrentAvatar = () => {
    const current = avatars.find(a => a.isCurrent);
    return current?.url || "";
  };

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0f0f1e]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#6366f1]"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0f0f1e] via-[#1a1a2e] to-[#16213e] p-4">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="mb-6">
          <button
            onClick={() => navigate("/")}
            className="flex items-center gap-2 text-[#818cf8] hover:text-[#6366f1] transition-colors mb-4"
          >
            <FiArrowLeft size={20} />
            <span>Back to Chat</span>
          </button>
          <h1 className="text-3xl font-bold text-gradient">Edit Profile</h1>
        </div>

        {/* Error Message */}
        {error && (
          <div className="mb-4 p-3 rounded-lg bg-[#ef4444]/20 border border-[#ef4444]/50 text-[#ef4444] text-sm">
            {error}
          </div>
        )}

        {/* Success Message */}
        {success && (
          <div className="mb-4 p-3 rounded-lg bg-[#10b981]/20 border border-[#10b981]/50 text-[#10b981] text-sm">
            {success}
          </div>
        )}

        {/* Avatar Management Section */}
        <section className="mb-6 glass-effect rounded-xl p-6">
          <h2 className="text-xl font-semibold text-[#e4e4e7] mb-4">Avatar Management</h2>
          
          {/* Current Avatar Display */}
          <div className="mb-6">
            <h3 className="text-sm font-medium text-[#a1a1aa] mb-3">Current Avatar</h3>
            {getCurrentAvatar() ? (
              <img 
                src={getCurrentAvatar()} 
                alt="Current avatar" 
                className="w-32 h-32 rounded-full object-cover border-2 border-[#6366f1]"
              />
            ) : (
              <div className="w-32 h-32 rounded-full bg-gradient-to-r from-[#6366f1] to-[#8b5cf6] flex items-center justify-center text-white text-2xl font-semibold border-2 border-[#6366f1]">
                {user.name?.[0]?.toUpperCase() || user.username?.[0]?.toUpperCase() || "U"}
              </div>
            )}
          </div>

          {/* Upload New Avatar */}
          <div className="mb-6">
            <label className="flex items-center gap-2 px-4 py-2 bg-[#16213e] border border-[#27272a] rounded-lg text-[#e4e4e7] hover:bg-[#2a2a3e] transition-colors cursor-pointer inline-flex">
              <FiUpload size={18} />
              <span>{uploadingAvatar ? "Uploading..." : "Upload New Avatar"}</span>
              <input
                type="file"
                accept="image/*"
                onChange={handleAvatarUpload}
                disabled={uploadingAvatar}
                className="hidden"
              />
            </label>
          </div>

          {/* Avatars List */}
          {loadingAvatars ? (
            <div className="flex items-center justify-center h-32">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#6366f1]"></div>
            </div>
          ) : (
            <div>
              <h3 className="text-sm font-medium text-[#a1a1aa] mb-3">
                Your Avatars ({avatars.length})
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                {avatars.map((avatar) => (
                  <div 
                    key={avatar._id} 
                    className={`
                      relative p-2 rounded-lg border-2 transition-all
                      ${avatar.isCurrent 
                        ? "border-[#6366f1] bg-[#6366f1]/10" 
                        : "border-[#27272a] bg-[#16213e] hover:border-[#2a2a3e]"
                      }
                    `}
                  >
                    <img 
                      src={avatar.url} 
                      alt="Avatar" 
                      className="w-full h-24 object-cover rounded mb-2"
                    />
                    {avatar.isCurrent && (
                      <div className="absolute top-3 right-3 bg-[#6366f1] text-white p-1 rounded-full">
                        <FiCheck size={12} />
                      </div>
                    )}
                    <div className="flex gap-2">
                      {!avatar.isCurrent && (
                        <button 
                          onClick={() => handleSwitchAvatar(avatar._id)}
                          className="flex-1 px-2 py-1 text-xs bg-[#6366f1] text-white rounded hover:bg-[#818cf8] transition-colors"
                        >
                          Set Current
                        </button>
                      )}
                      {avatars.length > 1 && (
                        <button 
                          onClick={() => handleDeleteAvatar(avatar._id)}
                          className="px-2 py-1 text-xs bg-[#ef4444] text-white rounded hover:bg-[#dc2626] transition-colors"
                        >
                          <FiTrash2 size={12} />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Profile Information Section */}
        <section className="glass-effect rounded-xl p-6">
          <h2 className="text-xl font-semibold text-[#e4e4e7] mb-4">Profile Information</h2>

          {/* Update Name */}
          <form onSubmit={handleUpdateName} className="mb-4">
            <label className="block text-sm font-medium text-[#e4e4e7] mb-2">
              Display Name
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                disabled={loading}
                className="flex-1 px-4 py-2 bg-[#16213e] border border-[#27272a] rounded-lg text-[#e4e4e7] placeholder-[#71717a] focus:outline-none focus:ring-2 focus:ring-[#6366f1] focus:border-transparent transition-all disabled:opacity-50"
                required
              />
              <button 
                type="submit" 
                disabled={loading}
                className="px-6 py-2 bg-gradient-to-r from-[#6366f1] to-[#8b5cf6] text-white rounded-lg hover:from-[#818cf8] hover:to-[#a78bfa] transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Update
              </button>
            </div>
          </form>

          {/* Update Username */}
          <form onSubmit={handleUpdateUsername} className="mb-4">
            <label className="block text-sm font-medium text-[#e4e4e7] mb-2">
              Username
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                disabled={loading}
                className="flex-1 px-4 py-2 bg-[#16213e] border border-[#27272a] rounded-lg text-[#e4e4e7] placeholder-[#71717a] focus:outline-none focus:ring-2 focus:ring-[#6366f1] focus:border-transparent transition-all disabled:opacity-50"
                required
              />
              <button 
                type="submit" 
                disabled={loading}
                className="px-6 py-2 bg-gradient-to-r from-[#6366f1] to-[#8b5cf6] text-white rounded-lg hover:from-[#818cf8] hover:to-[#a78bfa] transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Update
              </button>
            </div>
            <p className="mt-1 text-xs text-[#71717a]">
              Username must start with @ and can contain only letters and numbers. Example: @Ayaya12
            </p>
          </form>

          {/* Update Bio */}
          <form onSubmit={handleUpdateBio}>
            <label className="block text-sm font-medium text-[#e4e4e7] mb-2">
              Bio
            </label>
            <div className="mb-2">
              <textarea
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                disabled={loading}
                className="w-full px-4 py-2 bg-[#16213e] border border-[#27272a] rounded-lg text-[#e4e4e7] placeholder-[#71717a] focus:outline-none focus:ring-2 focus:ring-[#6366f1] focus:border-transparent transition-all disabled:opacity-50 resize-none"
                rows="4"
                maxLength={300}
                placeholder="Tell us about yourself..."
              />
              <div className="text-right text-xs text-[#71717a] mt-1">
                {bio.length}/300 characters
              </div>
            </div>
            <button 
              type="submit" 
              disabled={loading}
              className="px-6 py-2 bg-gradient-to-r from-[#6366f1] to-[#8b5cf6] text-white rounded-lg hover:from-[#818cf8] hover:to-[#a78bfa] transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Update Bio
            </button>
          </form>
        </section>
        
      </div>
    </div>
  );
}
