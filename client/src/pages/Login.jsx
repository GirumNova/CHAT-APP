// client/src/pages/Login.jsx
import React, { useState, useContext } from "react";
import { useNavigate, Link } from "react-router-dom";
import { FiEye, FiEyeOff } from "react-icons/fi";
import api from "../api/axios";
import { AuthContext } from "../context/AuthContext";

export default function Login() {
  const [form, setForm] = useState({ loginId: "", password: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const { login, fetchUser } = useContext(AuthContext);
  const navigate = useNavigate();

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setError(""); // Clear error on input change
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    
    if (!form.loginId.trim() || !form.password.trim()) {
      setError("Please fill in all fields");
      return;
    }

    try {
      setLoading(true);
      const res = await api.post("/auth/login", {
        loginId: form.loginId.trim(),
        password: form.password.trim(),
      });
      
      // Backend sets cookie and returns user data
      login(res.data.user);
      await fetchUser();
      navigate("/");
    } catch (err) {
      const errorMessage = err.response?.data?.message || "Login failed. Please try again.";
      setError(errorMessage);
      console.error("Login error:", err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#1C1E21] flex flex-col md:flex-row">
      {/* LEFT COLUMN - Interactive Zone */}
      <div className="w-full md:w-1/2 flex items-center justify-center p-6 md:p-12 order-2 md:order-1">
        <div className="w-full max-w-md">
          {/* Headline */}
          <div className="mb-8">
            <h1 className="text-3xl md:text-4xl font-bold text-[#FFFFFF] mb-2">
              Welcome back!
            </h1>
            <p className="text-lg md:text-xl text-[#FFFFFF]">
              Sign in to Nexus.
            </p>
          </div>

          {/* Error Message */}
          {error && (
            <div 
              className="mb-6 p-3 rounded-lg bg-red-500/20 border border-red-500/50 text-red-400 text-sm"
              role="alert"
            >
              {error}
            </div>
          )}

          {/* Login Form */}
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Email or Username Input */}
            <div>
              <label htmlFor="loginId" className="sr-only">
                Email or Username
              </label>
              <input
                id="loginId"
                name="loginId"
                type="text"
                placeholder="Email or Username"
                value={form.loginId}
                onChange={handleChange}
                required
                disabled={loading}
                className="w-full px-4 py-3 bg-[#282B2E] border border-[#282B2E] rounded-lg text-[#FFFFFF] placeholder-[#A0A3A6] focus:outline-none focus:border-[#00A3FF] transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                autoComplete="username"
                aria-label="Email or Username"
              />
            </div>

            {/* Password Input with Toggle */}
            <div className="relative">
              <label htmlFor="password" className="sr-only">
                Password
              </label>
              <input
                id="password"
                name="password"
                type={showPassword ? "text" : "password"}
                placeholder="Password"
                value={form.password}
                onChange={handleChange}
                required
                disabled={loading}
                className="w-full px-4 py-3 pr-12 bg-[#282B2E] border border-[#282B2E] rounded-lg text-[#FFFFFF] placeholder-[#A0A3A6] focus:outline-none focus:border-[#00A3FF] transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                autoComplete="current-password"
                aria-label="Password"
              />
              {/* Show Password Toggle */}
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#A0A3A6] hover:text-[#FFFFFF] transition-colors duration-200 focus:outline-none focus:text-[#00A3FF]"
                aria-label={showPassword ? "Hide password" : "Show password"}
                tabIndex={0}
              >
                {showPassword ? (
                  <FiEyeOff className="w-5 h-5" />
                ) : (
                  <FiEye className="w-5 h-5" />
                )}
              </button>
            </div>

            {/* Forgot Password Link */}
            <div className="text-right">
              <Link
                to="/forgot-password"
                className="text-sm text-[#00A3FF] hover:underline transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-[#00A3FF] focus:ring-offset-2 focus:ring-offset-[#1C1E21] rounded"
              >
                Forgot password?
              </Link>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-[#00A3FF] text-white font-semibold rounded-lg hover:bg-[#0090E6] transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-[#00A3FF] focus:outline-none focus:ring-2 focus:ring-[#00A3FF] focus:ring-offset-2 focus:ring-offset-[#1C1E21]"
            >
              {loading ? (
                <span className="flex items-center justify-center">
                  <svg 
                    className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" 
                    xmlns="http://www.w3.org/2000/svg" 
                    fill="none" 
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Logging in...
                </span>
              ) : (
                "Login"
              )}
            </button>
          </form>

          {/* Sign Up Link */}
          <div className="mt-6 text-center text-sm">
            <span className="text-[#A0A3A6]">Don't have an account? </span>
            <Link
              to="/signup"
              className="text-[#00A3FF] hover:underline transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-[#00A3FF] focus:ring-offset-2 focus:ring-offset-[#1C1E21] rounded"
            >
              Sign up
            </Link>
          </div>
        </div>
      </div>

      {/* RIGHT COLUMN - Brand Area */}
      <div className="w-full md:w-1/2 bg-[#282B2E] flex items-center justify-center p-8 md:p-12 order-1 md:order-2">
        <div className="w-full max-w-md">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 305 238"
            preserveAspectRatio="xMidYMid meet"
            className="w-full h-auto max-h-[200px] md:max-h-[400px] object-contain text-white"
          >
            <g transform="translate(0.000000,238.000000) scale(0.100000,-0.100000)" fill="currentColor" stroke="none">
              <path d="M1003 1743 c-10 -3 -13 -72 -13 -293 0 -268 -1 -289 -19 -311 -19
                -24 -22 -24 -258 -29 l-238 -5 -3 -339 c-2 -251 1 -342 10 -353 10 -12 55 -14
                272 -11 294 3 310 7 370 82 l31 38 5 191 c3 106 9 199 14 208 10 22 49 39 76
                32 12 -3 124 -127 256 -284 l235 -279 204 0 c112 0 210 3 219 6 14 5 16 41 16
                294 0 268 1 289 19 311 19 24 22 24 258 29 l238 5 3 340 c2 311 1 341 -15 353
                -22 16 -464 17 -527 1 -54 -13 -108 -57 -132 -106 -15 -32 -18 -66 -20 -209
                -1 -94 -4 -179 -8 -191 -8 -24 -51 -46 -77 -38 -11 4 -125 132 -255 286 l-235
                279 -207 -1 c-114 0 -213 -3 -219 -6z">
              </path>
            </g>
          </svg>
        </div>
      </div>

    </div>
  );
}
