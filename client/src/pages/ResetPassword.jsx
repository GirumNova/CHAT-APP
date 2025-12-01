// client/src/pages/ResetPassword.jsx
import React, { useState, useEffect } from "react";
import { useNavigate, useSearchParams, Link } from "react-router-dom";
import { FiEye, FiEyeOff, FiCheck, FiX } from "react-icons/fi";
import api from "../api/axios";

export default function ResetPassword() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  
  const [token, setToken] = useState("");
  const [form, setForm] = useState({ password: "", confirmPassword: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  // Extract token from URL query parameter
  useEffect(() => {
    const tokenFromUrl = searchParams.get("token");
    if (!tokenFromUrl) {
      setError("Invalid reset link. Please request a new password reset.");
    } else {
      setToken(tokenFromUrl);
    }
  }, [searchParams]);

  // Password strength calculation
  const calculatePasswordStrength = (password) => {
    let strength = 0;
    if (password.length >= 8) strength++;
    if (password.length >= 12) strength++;
    if (/[a-z]/.test(password)) strength++;
    if (/[A-Z]/.test(password)) strength++;
    if (/[0-9]/.test(password)) strength++;
    if (/[^A-Za-z0-9]/.test(password)) strength++;
    return Math.min(strength, 5); // Max strength is 5
  };

  const passwordStrength = calculatePasswordStrength(form.password);
  const strengthLabels = ["Very Weak", "Weak", "Fair", "Good", "Strong"];
  const strengthColors = ["#ef4444", "#f97316", "#eab308", "#22c55e", "#16a34a"];
  
  // Get strength label and color (handle edge cases)
  const strengthIndex = Math.max(0, Math.min(passwordStrength - 1, strengthLabels.length - 1));
  const strengthLabel = strengthLabels[strengthIndex] || strengthLabels[0];
  const strengthColor = strengthColors[strengthIndex] || strengthColors[0];

  // Password requirements checklist
  const requirements = [
    { id: "length", label: "At least 8 characters", met: form.password.length >= 8 },
    { id: "uppercase", label: "One uppercase letter", met: /[A-Z]/.test(form.password) },
    { id: "lowercase", label: "One lowercase letter", met: /[a-z]/.test(form.password) },
    { id: "number", label: "One number", met: /[0-9]/.test(form.password) },
    { id: "special", label: "One special character", met: /[^A-Za-z0-9]/.test(form.password) },
  ];

  const allRequirementsMet = requirements.every(req => req.met);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setError(""); // Clear error on input change
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    // Validation
    if (!token) {
      setError("Invalid reset link. Please request a new password reset.");
      return;
    }

    if (!form.password.trim()) {
      setError("Please enter a new password");
      return;
    }

    if (form.password.length < 8) {
      setError("Password must be at least 8 characters long");
      return;
    }

    if (!allRequirementsMet) {
      setError("Please ensure your password meets all requirements");
      return;
    }

    if (form.password !== form.confirmPassword) {
      setError("Passwords do not match");
      return;
    }

    try {
      setLoading(true);
      // Call backend /api/auth/reset-password endpoint
      await api.post("/auth/reset-password", {
        token,
        newPassword: form.password,
      });

      setSuccess(true);
      // Redirect to login page after 2 seconds
      setTimeout(() => {
        navigate("/login", { replace: true });
      }, 2000);
    } catch (err) {
      const errorMessage =
        err.response?.data?.message ||
        "Failed to reset password. The link may have expired. Please request a new one.";
      setError(errorMessage);
      console.error("Reset password error:", err);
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
          Reset Your Password
        </h1>
        <p className="text-center text-[#A0A3A6] text-sm">
          Enter your new password below
        </p>

        {/* Success Message */}
        {success && (
          <div className="text-center space-y-4">
            <div className="p-4 rounded-lg bg-green-600/20 border border-green-600/50">
              <p className="text-green-400 text-sm font-medium">
                ✓ Password reset successfully! Redirecting to login...
              </p>
            </div>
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
              {/* New Password Input */}
              <div>
                <label
                  htmlFor="password"
                  className="block text-sm font-medium text-[#FFFFFF] mb-2"
                >
                  New Password
                </label>
                <div className="relative">
                  <input
                    id="password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Enter your new password"
                    value={form.password}
                    onChange={handleChange}
                    required
                    disabled={loading || !token}
                    className="w-full px-4 py-3 pr-12 bg-[#1C1E21] border border-[#282B2E] rounded-lg text-white placeholder-[#A0A3A6] focus:outline-none focus:ring-2 focus:ring-[#00A3FF] transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                    autoComplete="new-password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#A0A3A6] hover:text-[#FFFFFF] transition-colors"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? (
                      <FiEyeOff className="w-5 h-5" />
                    ) : (
                      <FiEye className="w-5 h-5" />
                    )}
                  </button>
                </div>

                {/* Password Strength Meter */}
                {form.password && (
                  <div className="mt-2 space-y-2">
                    <div className="flex items-center gap-2">
                      <div className="flex-1 h-2 bg-[#1C1E21] rounded-full overflow-hidden">
                        <div
                          className="h-full transition-all duration-300 rounded-full"
                          style={{
                            width: `${(passwordStrength / 5) * 100}%`,
                            backgroundColor: strengthColor,
                          }}
                        />
                      </div>
                      <span
                        className="text-xs font-medium"
                        style={{
                          color: strengthColor,
                        }}
                      >
                        {strengthLabel}
                      </span>
                    </div>

                    {/* Password Requirements Checklist */}
                    <div className="space-y-1.5 mt-3">
                      {requirements.map((req) => (
                        <div
                          key={req.id}
                          className="flex items-center gap-2 text-xs"
                        >
                          {req.met ? (
                            <FiCheck className="text-green-400 flex-shrink-0" />
                          ) : (
                            <FiX className="text-red-400 flex-shrink-0" />
                          )}
                          <span
                            className={
                              req.met
                                ? "text-green-400"
                                : "text-[#A0A3A6]"
                            }
                          >
                            {req.label}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Confirm Password Input */}
              <div>
                <label
                  htmlFor="confirmPassword"
                  className="block text-sm font-medium text-[#FFFFFF] mb-2"
                >
                  Confirm Password
                </label>
                <div className="relative">
                  <input
                    id="confirmPassword"
                    name="confirmPassword"
                    type={showConfirmPassword ? "text" : "password"}
                    placeholder="Confirm your new password"
                    value={form.confirmPassword}
                    onChange={handleChange}
                    required
                    disabled={loading || !token}
                    className="w-full px-4 py-3 pr-12 bg-[#1C1E21] border border-[#282B2E] rounded-lg text-white placeholder-[#A0A3A6] focus:outline-none focus:ring-2 focus:ring-[#00A3FF] transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                    autoComplete="new-password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#A0A3A6] hover:text-[#FFFFFF] transition-colors"
                    aria-label={showConfirmPassword ? "Hide password" : "Show password"}
                  >
                    {showConfirmPassword ? (
                      <FiEyeOff className="w-5 h-5" />
                    ) : (
                      <FiEye className="w-5 h-5" />
                    )}
                  </button>
                </div>
                {form.confirmPassword && form.password !== form.confirmPassword && (
                  <p className="mt-1 text-xs text-red-400">
                    Passwords do not match
                  </p>
                )}
                {form.confirmPassword && form.password === form.confirmPassword && form.password && (
                  <p className="mt-1 text-xs text-green-400">
                    Passwords match
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={loading || !token || !allRequirementsMet || form.password !== form.confirmPassword}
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
                    Resetting Password...
                  </span>
                ) : (
                  "Reset Password"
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

