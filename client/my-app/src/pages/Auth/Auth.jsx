import { useState } from "react";

import RoleSelection from "./RoleSelection/RoleSelection";
import RegisterForm from "./RegisterForm/RegisterForm";
import LoginForm from "./LoginForm/LoginForm";

import "./Auth.scss";

export default function AuthMain({ onLoginSuccess, initialView = "LOGIN" }) {
  const [view, setView] = useState(() =>
    initialView === "ROLE_SELECT" ? "ROLE_SELECT" : "LOGIN",
  );

  const [role, setRole] = useState(null);

  const [successMessage, setSuccessMessage] = useState("");

  const handleSelectRole = (selectedRole) => {
    setRole(selectedRole);
    setView("REGISTER");
  };

  const showLogin = () => {
    setSuccessMessage("");
    setView("LOGIN");
  };

  const showRegister = () => {
    setSuccessMessage("");
    setRole(null);
    setView("ROLE_SELECT");
  };

  const handleRegisterSuccess = () => {
    setSuccessMessage("Đăng ký tài khoản thành công. Vui lòng đăng nhập.");

    setView("LOGIN");
  };

  return (
    <div className="auth-overlay">
      <header className="auth-header">
        <div className="auth-brand">
          <span className="auth-brand-icon">C</span>

          <div>
            <span className="auth-brand-name">ClassNova</span>

            <span className="auth-brand-description">
              Hệ thống quản lý học tập
            </span>
          </div>
        </div>

        <span className="auth-header-label">Cổng thông tin học tập</span>
      </header>

      <main className="auth-content auth-background">
        <div className="auth-container">
          <aside className="auth-introduction">
            <span className="auth-intro-label">NỀN TẢNG GIÁO DỤC</span>

            <h1>
              Không gian học tập
              <br />
              và giảng dạy.
            </h1>

            <div className="auth-intro-divider" />

            <p>
              ClassNova hỗ trợ giáo viên tổ chức lớp học, quản lý bài tập và kết
              nối với học sinh trong một môi trường học tập trực tuyến.
            </p>

            <div className="auth-intro-features">
              <div>
                <span>01</span>

                <p>Quản lý lớp học và tài liệu</p>
              </div>

              <div>
                <span>02</span>

                <p>Giao bài, nộp bài và chấm điểm</p>
              </div>

              <div>
                <span>03</span>

                <p>Trao đổi và theo dõi học tập</p>
              </div>
            </div>

            <div className="auth-intro-footer">
              ClassNova Learning Management System
            </div>
          </aside>

          <section className="auth-form-panel">
            {view === "LOGIN" && (
              <LoginForm
                onSwitchToRegister={showRegister}
                onLoginSuccess={onLoginSuccess}
                successMessage={successMessage}
              />
            )}

            {view === "ROLE_SELECT" && (
              <RoleSelection
                onSelectRole={handleSelectRole}
                onBack={showLogin}
              />
            )}

            {view === "REGISTER" && (
              <RegisterForm
                role={role}
                onBack={() => setView("ROLE_SELECT")}
                onSwitchToLogin={showLogin}
                onRegisterSuccess={handleRegisterSuccess}
              />
            )}
          </section>
        </div>
      </main>

      <footer className="auth-site-footer">
        <span>© {new Date().getFullYear()} ClassNova</span>

        <span>Hệ thống quản lý học tập trực tuyến</span>
      </footer>
    </div>
  );
}
