import { useState, useContext } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Info, CheckCircle2, AlertCircle } from "lucide-react";

import { AuthContext } from "../../contexts/AuthContext";
import { API_BASE_URL } from "../../config/api";
import { safeFetch } from "../../config/fetchHelper";

import "./JoinClass.scss";

export default function JoinClass() {
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();

  const [classCode, setClassCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState({
    type: "",
    message: "",
  });

  const email = user?.email || user?.Email || "";

  const handleJoin = async (e) => {
    e.preventDefault();

    if (!classCode.trim() || loading) return;

    const token = localStorage.getItem("token");

    if (!token) {
      setStatus({
        type: "error",
        message: "Vui lòng đăng nhập để tham gia lớp học.",
      });
      return;
    }

    setLoading(true);
    setStatus({ type: "", message: "" });

    try {
      const response = await safeFetch(`${API_BASE_URL}/api/classroom/join`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          Code: classCode.trim(),
        }),
      });

      if (!response.ok) {
        const message =
          typeof response.data === "string"
            ? response.data
            : response.data?.message;

        setStatus({
          type: "error",
          message: message || "Không thể tham gia lớp học. Vui lòng thử lại.",
        });

        return;
      }

      setStatus({
        type: "success",
        message: "Bạn đã tham gia lớp học thành công.",
      });

      setClassCode("");
    } catch {
      setStatus({
        type: "error",
        message: "Đã xảy ra lỗi. Vui lòng thử lại.",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="join-class-page">
      <header className="page-header">
        <Link to="/" className="back-link">
          <ArrowLeft size={16} strokeWidth={1.7} />
          Quay lại trang chủ
        </Link>

        <h1>Tham gia lớp học</h1>

        <p>Sử dụng mã lớp do giáo viên cung cấp để đăng ký tham gia lớp học.</p>
      </header>

      <div className="join-class-layout">
        <section className="join-class-panel">
          <div className="panel-header">
            <h2>Thông tin đăng ký</h2>
          </div>

          <form className="join-form" onSubmit={handleJoin}>
            <div className="form-group">
              <label>Tài khoản đăng ký</label>

              <div className="account-information">
                <strong>
                  {user?.fullName || user?.FullName || "Người dùng"}
                </strong>

                {email && <span>{email}</span>}
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="classCode">
                Mã lớp học <span className="required">*</span>
              </label>

              <input
                type="text"
                id="classCode"
                placeholder="Ví dụ: ABC123"
                value={classCode}
                onChange={(e) => setClassCode(e.target.value.toUpperCase())}
                maxLength={10}
                autoComplete="off"
                spellCheck={false}
                disabled={loading || status.type === "success"}
                aria-describedby="classCodeHelp"
                required
              />

              <small id="classCodeHelp">
                Nhập chính xác mã lớp được giáo viên cung cấp.
              </small>
            </div>

            {status.message && (
              <div
                className={`status-message ${status.type}`}
                role={status.type === "error" ? "alert" : "status"}
              >
                {status.type === "success" ? (
                  <CheckCircle2 size={17} />
                ) : (
                  <AlertCircle size={17} />
                )}

                <span>{status.message}</span>
              </div>
            )}

            <div className="form-actions">
              {status.type === "success" ? (
                <button
                  type="button"
                  className="primary-button"
                  onClick={() => navigate("/")}
                >
                  Về trang chủ
                </button>
              ) : (
                <>
                  <Link to="/" className="secondary-button">
                    Hủy
                  </Link>

                  <button
                    type="submit"
                    className="primary-button"
                    disabled={loading || !classCode.trim()}
                  >
                    {loading ? "Đang xử lý..." : "Tham gia lớp học"}
                  </button>
                </>
              )}
            </div>
          </form>
        </section>

        <aside className="join-class-help">
          <div className="panel-header">
            <h2>
              <Info size={17} strokeWidth={1.7} />
              Hướng dẫn
            </h2>
          </div>

          <div className="help-content">
            <p>Để tham gia một lớp học:</p>

            <ol>
              <li>Nhận mã lớp từ giáo viên phụ trách.</li>
              <li>Nhập mã vào ô mã lớp học.</li>
              <li>Nhấn nút Tham gia lớp học để xác nhận.</li>
            </ol>

            <div className="help-note">
              <strong>Lưu ý</strong>

              <p>
                Nếu mã lớp không hợp lệ, vui lòng liên hệ giáo viên để kiểm tra
                lại.
              </p>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
