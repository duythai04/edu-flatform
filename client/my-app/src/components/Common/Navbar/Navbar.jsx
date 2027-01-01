import { useContext, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Menu, Search, ChevronDown, LogOut } from "lucide-react";
import { AuthContext } from "../../../contexts/AuthContext";
import "./Navbar.scss";

const getInitials = (name) => {
  const parts = name?.trim().split(/\s+/).filter(Boolean) || [];

  if (!parts.length) return "?";

  return parts.length === 1
    ? parts[0][0].toUpperCase()
    : (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

const Navbar = ({ onToggleSidebar }) => {
  const { user, logout } = useContext(AuthContext);
  const [open, setOpen] = useState(false);
  const dropdownRef = useRef(null);

  const fullName = user?.fullName || localStorage.getItem("user_name") || "";
  const initials = getInitials(fullName);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (!dropdownRef.current?.contains(event.target)) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === "Escape") setOpen(false);
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const handleLogout = () => {
    setOpen(false);
    logout();
    window.dispatchEvent(new Event("storage"));
  };

  return (
    <nav className="navbar">
      <div className="navbar-left">
        <button
          type="button"
          className="sidebar-toggle"
          onClick={onToggleSidebar}
          aria-label="Mở hoặc đóng thanh điều hướng"
        >
          <Menu size={21} strokeWidth={1.7} />
        </button>

        <Link to="/" className="navbar-logo">
          <span className="logo-icon">C</span>
          <span className="logo-text">ClassNova</span>
        </Link>

        <span className="navbar-separator" />

        <span className="navbar-label">Quản lý lớp học</span>
      </div>

      <div className="navbar-middle">
        <div className="search-bar">
          <Search size={17} strokeWidth={1.7} />

          <input
            type="search"
            placeholder="Tìm kiếm lớp học..."
            aria-label="Tìm kiếm lớp học"
          />
        </div>
      </div>

      <div className="navbar-right">
        <div className="profile-wrapper" ref={dropdownRef}>
          <button
            type="button"
            className="navbar-profile"
            onClick={() => setOpen(!open)}
            aria-expanded={open}
            aria-label="Tài khoản người dùng"
          >
            <span className="profile-avatar">{initials}</span>

            <span className="profile-info">
              <span className="profile-name">{fullName || "Người dùng"}</span>

              <span className="profile-role">
                {user?.role === "Teacher"
                  ? "Giảng viên"
                  : user?.role === "Student"
                    ? "Học sinh"
                    : "Tài khoản"}
              </span>
            </span>

            <ChevronDown size={15} strokeWidth={1.7} />
          </button>

          {open && (
            <div className="profile-dropdown">
              <div className="dropdown-header">
                <p className="dropdown-name">{fullName || "Người dùng"}</p>

                <p className="dropdown-email">{user?.email}</p>
              </div>

              <div className="dropdown-divider" />

              <button
                type="button"
                className="dropdown-item logout"
                onClick={handleLogout}
              >
                <LogOut size={16} strokeWidth={1.7} />
                <span>Đăng xuất</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
