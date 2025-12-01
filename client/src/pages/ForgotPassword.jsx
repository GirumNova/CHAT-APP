// client/src/pages/ForgotPassword.jsx
import React, { useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/axios";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess(false);

    if (!email.trim()) {
      setError("Please enter your email address");
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setError("Please enter a valid email address");
      return;
    }

    try {
      setLoading(true);
      // Call backend to send reset email
      await api.post("/auth/forgot-password", { email: email.trim() });
      setSuccess(true);
    } catch (err) {
      const errorMessage =
        err.response?.data?.message ||
        "Failed to send reset email. Please try again.";
      setError(errorMessage);
      console.error("Forgot password error:", err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#1C1E21] p-4">
      <div className="w-full max-w-md bg-[#282B2E] rounded-2xl shadow-2xl p-8 space-y-6 fade-in">
        {/* Logo / SVG */}
        <div className="flex justify-center mb-6">
          <svg
            className="w-24 h-24 text-white"
            viewBox="0 0 305 238"
            xmlns="http://www.w3.org/2000/svg"
          >
            <g
              transform="translate(0.000000,238.000000) scale(0.100000,-0.100000)"
              fill="currentColor"
              stroke="none"
            >
              <path d="M1003 1743 c-10 -3 -13 -72 -13 -293 0 -268 -1 -289 -19 -311 -19
                -24 -22 -24 -258 -29 l-238 -5 -3 -339 c-2 -251 1 -342 10 -353 10 -12 55 -14
                272 -11 294 3 310 7 370 82 l31 38 5 191 c3 106 9 199 14 208 10 22 49 39 76
                32 12 -3 124 -127 256 -284 l235 -279 204 0 c112 0 210 3 219 6 14 5 16 41 16
                294 0 268 1 289 19 311 19 24 22 24 258 29 l238 5 3 340 c2 311 1 341 -15 353
                -22 16 -464 17 -527 1 -54 -13 -108 -57 -132 -106 -15 -32 -18 -66 -20 -209
                -1 -94 -4 -179 -8 -191 -8 -24 -51 -46 -77 -38 -11 4 -125 132 -255 286 l-235
                279 -207 -1 c-114 0 -213 -3 -219 -6z"
              ></path>
            </g>
          </svg>
        </div>

        {/* Headline */}
        <h1 className="text-2xl md:text-3xl font-bold text-white text-center">
          Forgot Your Password?
        </h1>
        <p className="text-center text-[#A0A3A6] text-sm">
          Enter your email to receive a reset link
        </p>

        {/* Success Message */}
        {success && (
          <div className="text-center space-y-4">
            <div className="p-4 rounded-lg bg-green-600/20 border border-green-600/50">
              <p className="text-green-600 text-sm">
                Password reset instructions have been sent to your email.
              </p>
            </div>
            <Link
              to="/login"
              className="inline-block text-[#00A3FF] hover:underline font-medium transition-colors"
            >
              Back to Login
            </Link>
          </div>
        )}

        {/* Error & Form */}
        {!success && (
          <>
            {error && (
              <div
                className="p-3 rounded-lg bg-red-500/20 border border-red-500/50 text-red-400 text-sm"
                role="alert"
              >
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="email"
                  className="block text-sm font-medium text-[#FFFFFF] mb-2"
                >
                  Email Address
                </label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  placeholder="Enter your email address"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setError("");
                  }}
                  required
                  disabled={loading}
                  className="w-full px-4 py-3 bg-[#1C1E21] border border-[#282B2E] rounded-lg text-white placeholder-[#A0A3A6] focus:outline-none focus:ring-2 focus:ring-[#00A3FF] transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  autoComplete="email"
                />
                <p className="mt-2 text-xs text-[#A0A3A6]">
                  We'll send you a link to reset your password.
                </p>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 bg-[#00A3FF] text-white font-semibold rounded-lg hover:bg-[#0090E6] transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <span className="flex items-center justify-center">
                    <svg
                      className="animate-spin -ml-1 mr-3 h-5 w-5 text-white"
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                    >
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                      ></circle>
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                      ></path>
                    </svg>
                    Sending...
                  </span>
                ) : (
                  "Send Reset Link"
                )}
              </button>
            </form>

            <div className="mt-4 text-center text-sm text-[#A0A3A6]">
              Remember your password?{" "}
              <Link
                to="/login"
                className="text-[#00A3FF] hover:underline font-medium"
              >
                Sign In
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
