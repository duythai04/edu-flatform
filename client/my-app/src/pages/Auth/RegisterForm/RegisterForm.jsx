import { useState } from "react";
import { ArrowLeft, Loader2 } from "lucide-react";
import { API_BASE_URL } from "../../../config/api";
import { safeFetch } from "../../../config/fetchHelper";

const RegisterForm = ({ role, onBack, onSwitchToLogin }) => {
  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    password: "",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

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
      setError("Vai trò không hợp lệ.");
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
        alert("Đăng ký thành công! Mời bạn đăng nhập.");
        onSwitchToLogin();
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
          "Đăng ký thất bại, vui lòng thử lại.",
      );
    } catch {
      setError("Đã xảy ra lỗi. Vui lòng thử lại.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-form">
      <button type="button" className="back-btn" onClick={onBack}>
        <ArrowLeft size={18} />
      </button>

      <h2>Đăng ký tài khoản</h2>

      <p>
        Vai trò:{" "}
        <strong>{role === "Teacher" ? "Giáo viên" : "Học sinh"}</strong>
      </p>

      {error && (
        <div
          className="error-message"
          role="alert"
          style={{
            color: "red",
            textAlign: "center",
            marginBottom: "10px",
          }}
        >
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div className="input-group">
          <label htmlFor="fullName">Họ và tên</label>

          <input
            id="fullName"
            type="text"
            required
            autoComplete="name"
            placeholder="Nhập tên"
            value={formData.fullName}
            onChange={(e) =>
              setFormData({
                ...formData,
                fullName: e.target.value,
              })
            }
          />
        </div>

        <div className="input-group">
          <label htmlFor="email">Email</label>

          <input
            id="email"
            type="email"
            required
            autoComplete="email"
            placeholder="email@gmail.com"
            value={formData.email}
            onChange={(e) =>
              setFormData({
                ...formData,
                email: e.target.value,
              })
            }
          />
        </div>

        <div className="input-group">
          <label htmlFor="password">Mật khẩu</label>

          <input
            id="password"
            type="password"
            required
            autoComplete="new-password"
            placeholder="••••••••"
            value={formData.password}
            onChange={(e) =>
              setFormData({
                ...formData,
                password: e.target.value,
              })
            }
          />
        </div>

        <button type="submit" className="btn-main" disabled={loading}>
          {loading ? <Loader2 className="spinner" size={18} /> : "Đăng ký ngay"}
        </button>
      </form>

      <div className="auth-footer">
        Đã có tài khoản? <span onClick={onSwitchToLogin}>Đăng nhập</span>
      </div>
    </div>
  );
};

export default RegisterForm;
