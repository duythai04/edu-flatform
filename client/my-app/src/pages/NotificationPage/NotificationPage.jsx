import { useContext, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Bell,
  Megaphone,
  FileText,
  Clock,
  ArrowLeft,
  ChevronRight,
} from "lucide-react";

import { AuthContext } from "../../contexts/AuthContext";
import { useDashboard } from "../../hooks/useDashboard";

import {
  parseDashboardDate,
  getDashboardActivities,
  getLastReadTime,
  markNotificationsRead,
} from "../../utils/dashboardUtils";

import "./NotificationPage.scss";

const filters = [
  { value: "all", label: "Tất cả" },
  { value: "announcement", label: "Thông báo lớp" },
  { value: "assignment", label: "Bài tập" },
];

function timeAgo(value) {
  const date = parseDashboardDate(value);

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
  const date = parseDashboardDate(value);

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

        {item.preview && <p className="notification-preview">{item.preview}</p>}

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
  const { user } = useContext(AuthContext);

  const userId = user?.id;

  const [filter, setFilter] = useState("all");

  const [lastReadTime] = useState(() => getLastReadTime(userId));

  const { data, isLoading, isError, isFetching, refetch } = useDashboard();

  const activities = getDashboardActivities(data);

  const feedItems = activities.map((item) => ({
    ...item,
    isUnread:
      (parseDashboardDate(item.createdAt)?.getTime() ?? 0) > lastReadTime,
  }));

  const loading = isLoading;

  const error =
    isError && !data ? "Không thể tải thông báo. Vui lòng thử lại." : "";

  const partialError = isError && Boolean(data);

  useEffect(() => {
    if (!data || isError || !userId) return;

    const items = getDashboardActivities(data);

    const latestReadTime = items.reduce(
      (latest, item) =>
        Math.max(latest, parseDashboardDate(item.createdAt)?.getTime() ?? 0),
      0,
    );

    if (latestReadTime > getLastReadTime(userId)) {
      markNotificationsRead(userId, latestReadTime);
    }
  }, [data, isError, userId]);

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
            Không thể cập nhật thông báo mới nhất. Đang hiển thị dữ liệu đã tải
            trước đó.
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

              <button
                type="button"
                className="filter-button"
                disabled={isFetching}
                onClick={() => refetch()}
              >
                {isFetching ? "Đang tải lại..." : "Thử lại"}
              </button>
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="empty-state">
              <Bell size={30} strokeWidth={1.3} />

              <h3>
                {partialError ? "Chưa tải được thông báo" : "Chưa có thông báo"}
              </h3>

              <p>
                {partialError
                  ? "Vui lòng thử cập nhật lại dữ liệu."
                  : "Các thông báo mới sẽ xuất hiện tại đây."}
              </p>

              {partialError && (
                <button
                  type="button"
                  className="filter-button"
                  disabled={isFetching}
                  onClick={() => refetch()}
                >
                  {isFetching ? "Đang tải lại..." : "Thử lại"}
                </button>
              )}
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
