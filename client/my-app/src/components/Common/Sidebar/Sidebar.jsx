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
  UserCheck,
} from "lucide-react";

import { AuthContext } from "../../../contexts/AuthContext";

import { useDashboard } from "../../../hooks/useDashboard";

import {
  getDashboardActivities,
  getLastReadTime,
  getUnreadCount,
  getNotificationStorageKey,
} from "../../../utils/dashboardUtils";

import "./Sidebar.scss";

const navigation = [
  {
    icon: Home,
    label: "Trang chủ",
    path: "/",
  },
  {
    icon: Bell,
    label: "Thông báo",
    path: "/notifications",
  },
  {
    icon: Calendar,
    label: "Lịch học",
    path: "/calendar",
  },
];

const tools = [
  {
    icon: GraduationCap,
    label: "Chấm điểm",
    path: "/grading",
  },
  {
    icon: ClipboardCheck,
    label: "Bài tập",
    path: "/assignments",
  },
  {
    icon: Users,
    label: "Học sinh",
    path: "/students",
  },
  {
    icon: UserCheck,
    label: "Điểm danh",
    path: "/attendance",
  },
];

const MAX_VISIBLE_CLASSES = 3;

export default function Sidebar({ isOpen, onClose }) {
  const { user } = useContext(AuthContext);

  const { data, isLoading, isError } = useDashboard();

  const userId = user?.id;

  const [, setReadVersion] = useState(0);

  const myClasses = data?.classrooms ?? [];

  const loading = isLoading;

  const error = isError && !data;

  const isTeacher =
    String(user?.role ?? user?.Role ?? "").toLowerCase() === "teacher";

  const classActionPath = isTeacher ? "/create-class" : "/join-class";

  const isClassListScrollable = myClasses.length > MAX_VISIBLE_CLASSES;

  const activities = getDashboardActivities(data);

  const lastReadTime = getLastReadTime(userId);

  const unreadCount = getUnreadCount(activities, lastReadTime);

  useEffect(() => {
    if (!userId) return;

    const refreshUnread = (event) => {
      if (
        event.type === "storage" &&
        event.key !== null &&
        event.key !== getNotificationStorageKey(userId)
      ) {
        return;
      }

      if (event.detail?.userId && event.detail.userId !== userId) {
        return;
      }

      setReadVersion((previous) => previous + 1);
    };

    window.addEventListener("notificationsRead", refreshUnread);

    window.addEventListener("storage", refreshUnread);

    return () => {
      window.removeEventListener("notificationsRead", refreshUnread);

      window.removeEventListener("storage", refreshUnread);
    };
  }, [userId]);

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

            {myClasses.length > 0 && (
              <div
                className={`sidebar-classes${
                  isClassListScrollable ? " scrollable" : ""
                }`}
                role="region"
                aria-label="Danh sách lớp học"
                tabIndex={isClassListScrollable ? 0 : undefined}
              >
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
              </div>
            )}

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

            {tools
              .filter(
                ({ path }) =>
                  isTeacher || !["/grading", "/students"].includes(path),
              )
              .map(({ icon: Icon, label, path }) => (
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
          <span>ClassNova</span>

          <small>Hệ thống quản lý học tập</small>
        </div>
      </aside>
    </>
  );
}
