"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { API_ENDPOINTS, API_BASE_URL, apiRequest } from "../../lib/api";
import SocialCartLogo from "../../components/brand/socialCartLogo";
import "./login.css";

export default function Login({ onClose }) {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: "", text: "" });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage({ type: "", text: "" });

    try {
      const responseData = await apiRequest(API_ENDPOINTS.login, {
        method: "POST",
        body: JSON.stringify({
          username,
          password: password,
        }),
      });

      {
        const token = typeof responseData === "string"
          ? responseData
          : responseData?.token ||
            responseData?.jwt ||
            responseData?.accessToken ||
            responseData?.data?.token;
        const role = typeof responseData === "object"
          ? responseData?.role || responseData?.data?.role
          : "USER";

        if (!token) {
          setMessage({
            type: "error",
            text: "Login succeeded, but no JWT token was returned.",
          });
          return;
        }

        const storage = rememberMe ? window.localStorage : window.sessionStorage;
        storage.setItem("jwt", token);
        storage.setItem("role", role);
        const otherStorage = rememberMe ? window.sessionStorage : window.localStorage;
        otherStorage.removeItem("jwt");
        otherStorage.removeItem("role");
        window.dispatchEvent(new Event("auth-change"));
        onClose?.();
        router.replace(role === "ADMIN" ? "/admin" : "/profile");
      }
    } catch (error) {
      setMessage({
        type: "error",
        text: error.status === 401 || error.status === 403 ? `Invalid username or password (${error.status})` : `Cannot connect to server (${API_BASE_URL})`,
      });
    } finally {
      setLoading(false);
    }
  };

  const authCard = (
    <div className="auth-card" onClick={(event) => event.stopPropagation()}>
      {onClose && (
        <button type="button" className="auth-close" onClick={onClose} aria-label="Close login">
          ×
        </button>
      )}
        {/* Header */}
        <div className="auth-header">
          <SocialCartLogo className="auth-logo" />
          <h1 id="login-title" className="auth-title">Welcome Back</h1>
          <p className="auth-subtitle">Sign in to your account</p>
        </div>

        {/* Server Response Feedback */}
        {message.text && (
          <div className={`auth-alert ${message.type === "success" ? "alert-success" : "alert-error"}`}>
            {message.text}
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="auth-form">
          <div className="form-group">
            <label htmlFor="username">Username</label>
            <input
              id="username"
              type="text"
              placeholder="Enter your username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <div className="password-header">
              <label htmlFor="password">Password</label>
              <Link href="/forgot-password" className="forgot-link">
                Forgot password?
              </Link>
            </div>
            <div className="password-input-wrapper">
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <button
                type="button"
                className="pwd-toggle"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>
          </div>

          <div className="form-options">
            <label className="remember-checkbox">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
              />
              <span>Remember me</span>
            </label>
          </div>

          <button type="submit" className="submit-btn" disabled={loading}>
            {loading ? "Signing In..." : "Sign In"}
          </button>
        </form>

        <div className="auth-divider">
          <span>OR</span>
        </div>

        <button type="button" className="google-btn">
          <svg className="google-icon" width="18" height="18" viewBox="0 0 24 24">
            <path
              fill="#4285F4"
              d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
            />
            <path
              fill="#34A853"
              d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.33 24 12 24z"
            />
            <path
              fill="#FBBC05"
              d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.18 0 9.98 0 12s.45 3.82 1.25 5.42l4.03-3.15z"
            />
            <path
              fill="#EA4335"
              d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z"
            />
          </svg>
          Continue with Google
        </button>

        <p className="auth-switch">
          Don&apos;t have an account?{" "}
          <Link
            href="/authentication/signup"
            onClick={() => onClose?.()}
          >
            Create Account
          </Link>
        </p>
      </div>
  );

  if (onClose) {
    return (
      <div
        className="auth-modal-layer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="login-title"
        onClick={onClose}
      >
        {authCard}
      </div>
    );
  }

  return <div className="auth-page">{authCard}</div>;
}

/*
Request: POST /auth/login
{
  "username": "maya",
  "password": "secret"
}
Response: { "accessToken": "jwt-token", "role": "USER" | "SHOP" | "ADMIN" }
*/