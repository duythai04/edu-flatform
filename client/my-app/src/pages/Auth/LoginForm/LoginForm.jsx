import { useState } from "react";
import { Eye, EyeOff, AlertCircle, CheckCircle2 } from "lucide-react";

import { API_BASE_URL } from "../../../config/api";
import { safeFetch } from "../../../config/fetchHelper";

export default function LoginForm({
  onSwitchToRegister,
  onLoginSuccess,
  successMessage,
}) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = async (e) => {
    e.preventDefault();

    if (loading) return;

    setError("");

    if (!email.trim() || !password) {
      setError("Vui lòng nhập email và mật khẩu.");
      return;
    }

    setLoading(true);

    try {
      const response = await safeFetch(`${API_BASE_URL}/api/v1/auth/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: email.trim(),
          password,
        }),
      });

      if (response.status === 0) {
        setError("Không thể kết nối đến máy chủ.");
        return;
      }

      if (!response.ok) {
        const message =
          typeof response.data === "string"
            ? response.data
            : response.data?.message;

        setError(message || "Email hoặc mật khẩu không đúng.");

        return;
      }

      const data = response.data;

      if (!data?.accessToken) {
        setError("Thông tin xác thực không hợp lệ.");
        return;
      }

      localStorage.setItem("user_name", data.fullName);
      localStorage.setItem("user_role", data.role);

      onLoginSuccess(data.accessToken, {
        fullName: data.fullName,
        role: data.role,
        email: data.email,
      });
    } catch {
      setError("Đã xảy ra lỗi. Vui lòng thử lại.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-form">
      <div className="auth-form-heading">
        <span className="auth-form-caption">TÀI KHOẢN NGƯỜI DÙNG</span>

        <h2>Đăng nhập</h2>

        <p>Đăng nhập để truy cập không gian học tập của bạn.</p>
      </div>

      {successMessage && !error && (
        <div className="auth-message success" role="status">
          <CheckCircle2 size={17} />
          <span>{successMessage}</span>
        </div>
      )}

      {error && (
        <div className="auth-message error" role="alert">
          <AlertCircle size={17} />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleLogin}>
        <div className="input-group">
          <label htmlFor="login-email">Địa chỉ email</label>

          <input
            id="login-email"
            name="email"
            type="email"
            autoComplete="username"
            placeholder="Nhập địa chỉ email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={loading}
            required
          />
        </div>

        <div className="input-group">
          <label htmlFor="login-password">Mật khẩu</label>

          <div className="password-field">
            <input
              id="login-password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder="Nhập mật khẩu"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={loading}
              required
            />

            <button
              type="button"
              className="password-toggle"
              aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
              onClick={() => setShowPassword((prev) => !prev)}
            >
              {showPassword ? (
                <EyeOff size={17} strokeWidth={1.7} />
              ) : (
                <Eye size={17} strokeWidth={1.7} />
              )}
            </button>
          </div>
        </div>

        <button type="submit" className="btn-main" disabled={loading}>
          {loading ? "Đang đăng nhập..." : "Đăng nhập"}
        </button>
      </form>

      <div className="auth-footer">
        <span>Chưa có tài khoản?</span>

        <button type="button" onClick={onSwitchToRegister} disabled={loading}>
          Đăng ký tài khoản
        </button>
      </div>
    </div>
  );
}
