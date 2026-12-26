import { useState } from "react";
import { ArrowLeft, Eye, EyeOff, AlertCircle } from "lucide-react";

import { API_BASE_URL } from "../../../config/api";
import { safeFetch } from "../../../config/fetchHelper";

export default function RegisterForm({
  role,
  onBack,
  onSwitchToLogin,
  onRegisterSuccess,
}) {
  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    password: "",
    confirmPassword: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (loading) return;

    setError("");

    const fullName = formData.fullName.trim();
    const email = formData.email.trim().toLowerCase();
    const password = formData.password;

    if (!fullName || !email || !password) {
      setError("Vui lòng điền đầy đủ thông tin.");
      return;
    }

    if (!["Teacher", "Student"].includes(role)) {
      setError("Vai trò tài khoản không hợp lệ.");
      return;
    }

    if (password.length < 8) {
      setError("Mật khẩu phải có ít nhất 8 ký tự.");
      return;
    }

    if (password !== formData.confirmPassword) {
      setError("Mật khẩu xác nhận không khớp.");
      return;
    }

    setLoading(true);

    try {
      const response = await safeFetch(`${API_BASE_URL}/api/v1/auth/register`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          fullName,
          email,
          password,
          role,
        }),
      });

      if (response.ok) {
        onRegisterSuccess();
        return;
      }

      if (response.status === 0) {
        setError("Không thể kết nối đến máy chủ.");
        return;
      }

      if (typeof response.data === "string") {
        setError(response.data);
        return;
      }

      if (response.data?.errors) {
        const messages = Object.values(response.data.errors).flat();

        setError(messages.join(" "));
        return;
      }

      setError(
        response.data?.message ||
          response.data?.title ||
          "Đăng ký thất bại. Vui lòng thử lại.",
      );
    } catch {
      setError("Đã xảy ra lỗi. Vui lòng thử lại.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-form register-form">
      <button
        type="button"
        className="auth-back-link"
        onClick={onBack}
        disabled={loading}
      >
        <ArrowLeft size={15} strokeWidth={1.7} />
        Quay lại chọn vai trò
      </button>

      <div className="auth-form-heading">
        <span className="auth-form-caption">ĐĂNG KÝ NGƯỜI DÙNG</span>

        <h2>Tạo tài khoản</h2>

        <p>Điền thông tin để đăng ký sử dụng EduClass.</p>
      </div>

      <div className="auth-role-info">
        <span>Vai trò đăng ký</span>

        <strong>{role === "Teacher" ? "Giáo viên" : "Học sinh"}</strong>
      </div>

      {error && (
        <div className="auth-message error" role="alert">
          <AlertCircle size={17} />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div className="input-group">
          <label htmlFor="register-name">
            Họ và tên <span className="required">*</span>
          </label>

          <input
            id="register-name"
            name="fullName"
            type="text"
            autoComplete="name"
            placeholder="Nhập họ và tên"
            value={formData.fullName}
            onChange={handleChange}
            disabled={loading}
            required
          />
        </div>

        <div className="input-group">
          <label htmlFor="register-email">
            Địa chỉ email <span className="required">*</span>
          </label>

          <input
            id="register-email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="Nhập địa chỉ email"
            value={formData.email}
            onChange={handleChange}
            disabled={loading}
            required
          />
        </div>

        <div className="input-group">
          <label htmlFor="register-password">
            Mật khẩu <span className="required">*</span>
          </label>

          <div className="password-field">
            <input
              id="register-password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              placeholder="Nhập mật khẩu"
              value={formData.password}
              onChange={handleChange}
              disabled={loading}
              minLength={8}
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

          <small>Mật khẩu có ít nhất 8 ký tự.</small>
        </div>

        <div className="input-group">
          <label htmlFor="register-confirm-password">
            Xác nhận mật khẩu
            <span className="required"> *</span>
          </label>

          <input
            id="register-confirm-password"
            name="confirmPassword"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            placeholder="Nhập lại mật khẩu"
            value={formData.confirmPassword}
            onChange={handleChange}
            disabled={loading}
            required
          />
        </div>

        <button type="submit" className="btn-main" disabled={loading}>
          {loading ? "Đang đăng ký..." : "Tạo tài khoản"}
        </button>
      </form>

      <div className="auth-footer">
        <span>Đã có tài khoản?</span>

        <button type="button" onClick={onSwitchToLogin} disabled={loading}>
          Đăng nhập
        </button>
      </div>
    </div>
  );
}
