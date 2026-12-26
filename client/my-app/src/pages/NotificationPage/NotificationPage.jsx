import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Bell,
  Megaphone,
  FileText,
  Clock,
  ArrowLeft,
  ChevronRight,
} from "lucide-react";

import { API_BASE_URL } from "../../config/api";
import { safeFetch } from "../../config/fetchHelper";

import "./NotificationPage.scss";

const filters = [
  { value: "all", label: "Tất cả" },
  { value: "announcement", label: "Thông báo lớp" },
  { value: "assignment", label: "Bài tập" },
];

function parseDate(value) {
  if (!value) return null;

  const normalized = /(?:Z|[+-]\d{2}:\d{2})$/i.test(value)
    ? value
    : `${value}Z`;

  const date = new Date(normalized);

  return Number.isNaN(date.getTime()) ? null : date;
}

function timeAgo(value) {
  const date = parseDate(value);

  if (!date) return "";

  const minutes = Math.floor((Date.now() - date.getTime()) / 60000);

  if (minutes < 1) return "Vừa xong";
  if (minutes < 60) return `${minutes} phút trước`;

  const hours = Math.floor(minutes / 60);

  if (hours < 24) return `${hours} giờ trước`;

  return date.toLocaleDateString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

function formatDeadline(value) {
  const date = parseDate(value);

  if (!date) return "";

  if (date.getTime() < Date.now()) {
    return "Đã hết hạn";
  }

  return `Hạn nộp: ${date.toLocaleString("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  })}`;
}

function NotificationItem({ item }) {
  const isAssignment = item.type === "assignment";
  const Icon = isAssignment ? FileText : Megaphone;

  const path = isAssignment
    ? `/assignment/${item.id}`
    : `/class/${item.classroomId}`;

  return (
    <Link
      to={path}
      className={`notification-item${item.isUnread ? " unread" : ""}`}
    >
      <div className="notification-icon">
        <Icon size={19} strokeWidth={1.7} />
      </div>

      <div className="notification-content">
        <div className="notification-meta">
          <span className="class-name">{item.className}</span>

          <span className="meta-divider">·</span>

          <span className="notification-type">
            {isAssignment ? "Bài tập" : "Thông báo"}
          </span>

          {item.isUnread && <span className="unread-label">Mới</span>}
        </div>

        <h3>
          {isAssignment && "Bài tập mới: "}
          {item.title}
        </h3>

        {(item.content || item.description) && (
          <p className="notification-preview">
            {item.content || item.description}
          </p>
        )}

        {isAssignment && item.dueDate && (
          <div className="notification-deadline">
            <Clock size={13} strokeWidth={1.7} />
            <span>{formatDeadline(item.dueDate)}</span>
          </div>
        )}
      </div>

      <div className="notification-right">
        <span className="notification-time">{timeAgo(item.createdAt)}</span>

        <ChevronRight size={17} strokeWidth={1.6} />
      </div>
    </Link>
  );
}

export default function NotificationPage() {
  const [feedItems, setFeedItems] = useState([]);
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [partialError, setPartialError] = useState(false);

  const token = localStorage.getItem("token");

  useEffect(() => {
    let active = true;

    const fetchNotifications = async () => {
      setLoading(true);
      setError("");
      setPartialError(false);

      try {
        if (!token) {
          setFeedItems([]);
          setError("Vui lòng đăng nhập để xem thông báo.");
          return;
        }

        const headers = {
          Authorization: `Bearer ${token}`,
        };

        const lastRead = localStorage.getItem("lastReadNotifications");

        const lastReadTime = parseDate(lastRead)?.getTime() || 0;
        const readAt = new Date().toISOString();

        const response = await safeFetch(`${API_BASE_URL}/api/classroom/my`, {
          headers,
        });

        if (!active) return;

        if (!response.ok || !Array.isArray(response.data)) {
          setError("Không thể tải danh sách lớp học.");
          return;
        }

        const classes = response.data.filter((cls) => cls.id);

        const results = await Promise.all(
          classes.map(async (cls) => {
            const [announcements, assignments] = await Promise.all([
              safeFetch(`${API_BASE_URL}/api/announcement/class/${cls.id}`, {
                headers,
              }),
              safeFetch(
                `${API_BASE_URL}/api/assignment/class/${cls.id}/upcoming`,
                { headers },
              ),
            ]);

            return {
              classroom: cls,
              announcements,
              assignments,
            };
          }),
        );

        if (!active) return;

        const items = [];
        let hasError = false;

        results.forEach(({ classroom, announcements, assignments }) => {
          const sources = [
            {
              response: announcements,
              type: "announcement",
            },
            {
              response: assignments,
              type: "assignment",
            },
          ];

          sources.forEach(({ response, type }) => {
            if (!response.ok || !Array.isArray(response.data)) {
              hasError = true;
              return;
            }

            response.data.forEach((item) => {
              items.push({
                ...item,
                type,
                classroomId: classroom.id,
                className: classroom.name,
                isUnread:
                  (parseDate(item.createdAt)?.getTime() || 0) > lastReadTime,
              });
            });
          });
        });

        items.sort(
          (a, b) =>
            (parseDate(b.createdAt)?.getTime() || 0) -
            (parseDate(a.createdAt)?.getTime() || 0),
        );

        setFeedItems(items);
        setPartialError(hasError);

        if (!hasError) {
          localStorage.setItem("lastReadNotifications", readAt);

          window.dispatchEvent(new Event("notificationsRead"));
        }
      } catch (err) {
        console.error("notifications:", err);

        if (active) {
          setError("Không thể tải thông báo. Vui lòng thử lại.");
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchNotifications();

    return () => {
      active = false;
    };
  }, [token]);

  const counts = {
    all: feedItems.length,
    announcement: feedItems.filter((item) => item.type === "announcement")
      .length,
    assignment: feedItems.filter((item) => item.type === "assignment").length,
  };

  const filteredItems =
    filter === "all"
      ? feedItems
      : feedItems.filter((item) => item.type === filter);

  return (
    <div className="notification-page">
      <header className="page-header">
        <Link to="/" className="back-link">
          <ArrowLeft size={16} strokeWidth={1.7} />
          Quay lại trang chủ
        </Link>

        <h1>Thông báo</h1>

        <p>Theo dõi các thông báo và bài tập từ lớp học của bạn.</p>
      </header>

      <section className="notification-panel">
        <div className="panel-header">
          <h2>
            <Bell size={18} strokeWidth={1.7} />
            Hộp thông báo
          </h2>

          {!loading && !error && (
            <span className="total-count">{feedItems.length} thông báo</span>
          )}
        </div>

        <div className="notification-filters">
          {filters.map(({ value, label }) => (
            <button
              type="button"
              key={value}
              className={`filter-button${filter === value ? " active" : ""}`}
              aria-pressed={filter === value}
              onClick={() => setFilter(value)}
            >
              {label}

              <span className="filter-count">{counts[value]}</span>
            </button>
          ))}
        </div>

        {partialError && (
          <p className="error-message" role="alert">
            Một số thông báo chưa tải được.
          </p>
        )}

        <div className="notification-list">
          {loading ? (
            <div className="empty-state">
              <p>Đang tải thông báo...</p>
            </div>
          ) : error ? (
            <div className="empty-state error-state">
              <h3>Không thể tải dữ liệu</h3>
              <p>{error}</p>
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="empty-state">
              <Bell size={30} strokeWidth={1.3} />

              <h3>
                {partialError ? "Chưa tải được thông báo" : "Chưa có thông báo"}
              </h3>

              <p>
                {partialError
                  ? "Vui lòng tải lại trang để kiểm tra."
                  : "Các thông báo mới sẽ xuất hiện tại đây."}
              </p>
            </div>
          ) : (
            filteredItems.map((item) => (
              <NotificationItem
                key={`${item.classroomId}-${item.type}-${item.id}`}
                item={item}
              />
            ))
          )}
        </div>

        {!loading && !error && filteredItems.length > 0 && (
          <div className="panel-footer">
            Hiển thị {filteredItems.length} / {feedItems.length} thông báo
          </div>
        )}
      </section>
    </div>
  );
}
