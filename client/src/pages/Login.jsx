import React, { useState, useContext } from "react";
import { useNavigate, Link } from "react-router-dom";
import api from "../api/axios";
import { AuthContext } from "../context/AuthContext";

export default function Login() {
  const [form, setForm] = useState({ loginId: "", password: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const { login, fetchUser } = useContext(AuthContext);
  const navigate = useNavigate();

  const handleChange = (e) =>
    setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(""); // Clear previous errors
    
    try {
      setLoading(true);
      const payload = {
        loginId: form.loginId.trim(),
        password: form.password.trim(),
      };
      const res = await api.post("/auth/login", payload);
      
      // Backend sets cookie and returns { user: {...} }
      // Store basic user info from login response
      login(res.data.user);
      
      // Fetch full user data from /users/me endpoint
      await fetchUser();
      
      // Redirect to home/chat
      navigate("/");
    } catch (err) {
      // Handle errors with user-friendly messages
      const errorMessage = err.response?.data?.message || "Login failed. Please try again.";
      setError(errorMessage);
      console.error("Login error:", err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: 400, margin: "60px auto", textAlign: "center" }}>
      <h2>Login</h2>
      {error && (
        <div style={{ color: "red", marginBottom: "10px", padding: "10px", backgroundColor: "#ffe6e6", borderRadius: "4px" }}>
          {error}
        </div>
      )}
      <form onSubmit={handleSubmit}>
        <input 
          name="loginId" 
          placeholder="Username or Email" 
          value={form.loginId}
          onChange={handleChange} 
          required 
          disabled={loading}
        /><br/>
        <input 
          name="password" 
          placeholder="Password" 
          type="password" 
          value={form.password}
          onChange={handleChange} 
          required 
          disabled={loading}
        /><br/>
        <button type="submit" disabled={loading}>
          {loading ? "Logging in..." : "Login"}
        </button>
      </form>
      <p>Don't have an account? <Link to="/signup">Sign Up</Link></p>
    </div>
  );
}
