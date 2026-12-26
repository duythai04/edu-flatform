import { useState, useEffect, useContext } from "react";
import { Link, NavLink } from "react-router-dom";
import {
  Home,
  Bell,
  Calendar,
  Plus,
  BookOpen,
  ClipboardCheck,
  Users,
  GraduationCap,
} from "lucide-react";

import { AuthContext } from "../../../contexts/AuthContext";
import { API_BASE_URL } from "../../../config/api";
import { safeFetch } from "../../../config/fetchHelper";

import "./Sidebar.scss";

const navigation = [
  { icon: Home, label: "Trang chủ", path: "/" },
  { icon: Bell, label: "Thông báo", path: "/notifications" },
  { icon: Calendar, label: "Lịch học", path: "/calendar" },
];

const tools = [
  { icon: GraduationCap, label: "Chấm điểm", path: "/grading" },
  { icon: ClipboardCheck, label: "Bài tập", path: "/assignments" },
  { icon: Users, label: "Học sinh", path: "/students" },
];

export default function Sidebar({ isOpen, onClose }) {
  const { user } = useContext(AuthContext);

  const [myClasses, setMyClasses] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const token = localStorage.getItem("token");
  const isTeacher = (user?.role || user?.Role) === "Teacher";
  const classActionPath = isTeacher ? "/create-class" : "/join-class";

  useEffect(() => {
    let active = true;

    const fetchData = async () => {
      if (!token) return;

      const headers = {
        Authorization: `Bearer ${token}`,
      };

      try {
        const response = await safeFetch(`${API_BASE_URL}/api/classroom/my`, {
          headers,
        });

        if (!active) return;

        if (!response.ok) {
          setError(true);
          return;
        }

        const classes = Array.isArray(response.data) ? response.data : [];

        setMyClasses(classes);
        setError(false);

        if (!classes.length) {
          setUnreadCount(0);
          return;
        }

        const requests = classes
          .filter((cls) => cls.id)
          .flatMap((cls) => [
            safeFetch(`${API_BASE_URL}/api/announcement/class/${cls.id}`, {
              headers,
            }),
            safeFetch(
              `${API_BASE_URL}/api/assignment/class/${cls.id}/upcoming`,
              { headers },
            ),
          ]);

        const results = await Promise.all(requests);

        const lastRead = localStorage.getItem("lastReadNotifications");
        const lastReadDate = lastRead ? new Date(lastRead) : new Date(0);

        const total = results.reduce((count, result) => {
          if (!result?.ok || !Array.isArray(result.data)) {
            return count;
          }

          return (
            count +
            result.data.filter(
              (item) =>
                item?.createdAt && new Date(item.createdAt) > lastReadDate,
            ).length
          );
        }, 0);

        if (active) setUnreadCount(total);
      } catch (error) {
        console.error("sidebar:", error);

        if (active) setError(true);
      } finally {
        if (active) setLoading(false);
      }
    };

    if (token) {
      fetchData();
    } else {
      setMyClasses([]);
      setUnreadCount(0);
      setLoading(false);
    }

    window.addEventListener("notificationsRead", fetchData);

    return () => {
      active = false;
      window.removeEventListener("notificationsRead", fetchData);
    };
  }, [token]);

  const handleItemClick = () => {
    if (window.innerWidth <= 1024) {
      onClose?.();
    }
  };

  const navLinkClass = ({ isActive }) => `nav-item${isActive ? " active" : ""}`;

  return (
    <>
      <div
        className={`sidebar-overlay${isOpen ? " show" : ""}`}
        onClick={onClose}
        aria-hidden="true"
      />

      <aside className={`sidebar${isOpen ? " open" : ""}`}>
        <nav className="sidebar-content" aria-label="Điều hướng chính">
          <div className="sidebar-group">
            <h4 className="section-title">Tổng quan</h4>

            {navigation.map(({ icon: Icon, label, path }) => (
              <NavLink
                key={path}
                to={path}
                end={path === "/"}
                className={navLinkClass}
                onClick={handleItemClick}
              >
                <div className="nav-item-content">
                  <Icon size={18} strokeWidth={1.7} />
                  <span className="nav-label">{label}</span>
                </div>

                {path === "/notifications" && unreadCount > 0 && (
                  <span className="nav-badge">
                    {unreadCount > 99 ? "99+" : unreadCount}
                  </span>
                )}
              </NavLink>
            ))}
          </div>

          <div className="sidebar-divider" />

          <div className="sidebar-group">
            <div className="section-header">
              <h4 className="section-title">Lớp học của tôi</h4>

              <span className="class-count">{myClasses.length}</span>
            </div>

            {loading && <p className="empty-msg">Đang tải lớp học...</p>}

            {!loading && error && (
              <p className="empty-msg error-msg">Không thể tải lớp học.</p>
            )}

            {!loading && !error && myClasses.length === 0 && (
              <p className="empty-msg">Chưa có lớp học.</p>
            )}

            {myClasses.map((cls) => (
              <NavLink
                key={cls.id}
                to={`/class/${cls.id}`}
                className={navLinkClass}
                onClick={handleItemClick}
                title={cls.name}
              >
                <div className="class-item-inner">
                  <BookOpen size={17} strokeWidth={1.7} />
                  <span className="class-name">{cls.name}</span>
                </div>
              </NavLink>
            ))}

            <Link
              to={classActionPath}
              className="btn-add-class"
              onClick={handleItemClick}
            >
              <Plus size={17} strokeWidth={1.7} />

              <span>{isTeacher ? "Tạo lớp học" : "Tham gia lớp học"}</span>
            </Link>
          </div>

          <div className="sidebar-divider" />

          <div className="sidebar-group">
            <h4 className="section-title">Công cụ</h4>

            {tools.map(({ icon: Icon, label, path }) => (
              <NavLink
                key={path}
                to={path}
                className={navLinkClass}
                onClick={handleItemClick}
              >
                <div className="nav-item-content">
                  <Icon size={18} strokeWidth={1.7} />
                  <span className="nav-label">{label}</span>
                </div>
              </NavLink>
            ))}
          </div>
        </nav>

        <div className="sidebar-footer">
          <span>EduClass</span>
          <small>Hệ thống quản lý học tập</small>
        </div>
      </aside>
    </>
  );
}
