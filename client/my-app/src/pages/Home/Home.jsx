import {
  memo,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";

import {
  Plus,
  LogIn,
  BookOpen,
  Bell,
  Clock,
  Calendar,
  ArrowRight,
  FileText,
  Megaphone,
} from "lucide-react";

import { AuthContext } from "../../contexts/AuthContext";
import { useDashboard } from "../../hooks/useDashboard";
import { API_BASE_URL } from "../../config/api";

import {
  parseDashboardDate,
  getDashboardActivities,
  getDashboardDeadlines,
} from "../../utils/dashboardUtils";

import "./Home.scss";

const EMPTY_LIST = [];

const PREFETCH_DELAY = 250;

const dateFormatter = new Intl.DateTimeFormat("vi-VN", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});

const deadlineFormatter = new Intl.DateTimeFormat("vi-VN", {
  hour: "2-digit",
  minute: "2-digit",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});

const pageDateFormatter = new Intl.DateTimeFormat("vi-VN", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
});

function timeAgo(value, now) {
  const date = parseDashboardDate(value);

  if (!date) return "";

  const minutes = Math.floor((now - date.getTime()) / 60000);

  if (minutes < 1) return "Vừa xong";

  if (minutes < 60) {
    return `${minutes} phút trước`;
  }

  const hours = Math.floor(minutes / 60);

  if (hours < 24) {
    return `${hours} giờ trước`;
  }

  return dateFormatter.format(date);
}

function formatDeadline(value) {
  const date = parseDashboardDate(value);

  return date ? deadlineFormatter.format(date) : "Chưa có thời hạn";
}

function getDeadlineStatus(value, now) {
  const date = parseDashboardDate(value);

  if (!date) return "";

  const hours = (date.getTime() - now) / 3600000;

  if (hours < 0) return "expired";

  if (hours < 24) return "urgent";

  if (hours < 72) return "soon";

  return "normal";
}

function getGreeting(now) {
  const hour = new Date(now).getHours();

  if (hour < 12) return "Chào buổi sáng";

  if (hour < 18) return "Chào buổi chiều";

  return "Chào buổi tối";
}

function useMinuteClock() {
  const [now, setNow] = useState(Date.now);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(Date.now());
    }, 60_000);

    return () => window.clearInterval(timer);
  }, []);

  return now;
}

function useClassroomPrefetch(userId, token) {
  const queryClient = useQueryClient();

  const timerRef = useRef(null);

  const cancelPrefetch = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);

      timerRef.current = null;
    }
  }, []);

  const schedulePrefetch = useCallback(
    (classroomId) => {
      cancelPrefetch();

      if (!userId || !token || !classroomId) {
        return;
      }

      if (navigator.connection?.saveData) {
        return;
      }

      const id = String(classroomId);

      timerRef.current = window.setTimeout(() => {
        timerRef.current = null;

        // không tải trước nhiều lớp cùng lúc
        if (
          queryClient.isFetching({
            queryKey: ["classroom-detail", userId],
          }) > 0
        ) {
          return;
        }

        void queryClient.prefetchQuery({
          // cùng query key với ClassDetail
          queryKey: ["classroom-detail", userId, id],

          staleTime: 60_000,

          gcTime: 300_000,

          retry: false,

          queryFn: async ({ signal }) => {
            const response = await fetch(
              `${API_BASE_URL}/api/classroom/${encodeURIComponent(id)}`,
              {
                headers: {
                  Authorization: `Bearer ${token}`,
                },

                signal,
              },
            );

            if (!response.ok) {
              throw new Error("Không thể tải trước dữ liệu lớp học.");
            }

            const data = await response.json();

            if (!data?.id) {
              throw new Error("Dữ liệu lớp học không hợp lệ.");
            }

            return data;
          },
        });
      }, PREFETCH_DELAY);
    },

    [userId, token, queryClient, cancelPrefetch],
  );

  useEffect(() => {
    return cancelPrefetch;
  }, [userId, token, cancelPrefetch]);

  return {
    schedulePrefetch,
    cancelPrefetch,
  };
}

const ClassroomCard = memo(function ClassroomCard({
  classroom,
  schedulePrefetch,
  cancelPrefetch,
}) {
  const isTeacher = classroom.role?.toLowerCase() === "teacher";

  const path = `/class/${classroom.id}`;

  const linkEvents = {
    onPointerEnter: (event) => {
      if (event.pointerType === "mouse" || event.pointerType === "pen") {
        schedulePrefetch(classroom.id);
      }
    },

    onPointerLeave: cancelPrefetch,

    onFocus: (event) => {
      if (event.currentTarget.matches(":focus-visible")) {
        schedulePrefetch(classroom.id);
      }
    },

    onBlur: cancelPrefetch,

    onClick: cancelPrefetch,
  };

  return (
    <article className="classroom-card">
      <div className="classroom-header">
        <div className="classroom-icon">
          <BookOpen size={22} strokeWidth={1.6} />
        </div>

        <span className="classroom-role">
          {isTeacher ? "Giáo viên" : "Học sinh"}
        </span>
      </div>

      <div className="classroom-body">
        <Link to={path} className="classroom-name" {...linkEvents}>
          {classroom.name}
        </Link>

        <p className="classroom-code">Mã lớp: {classroom.classCode || "—"}</p>

        <p className="classroom-description">
          {classroom.description || "Chưa có mô tả lớp học."}
        </p>
      </div>

      <div className="classroom-footer">
        <Link to={path} className="classroom-link" {...linkEvents}>
          Vào lớp học
          <ArrowRight size={15} strokeWidth={1.7} />
        </Link>
      </div>
    </article>
  );
});

const ActivityItem = memo(function ActivityItem({ item, now }) {
  const Icon = item.type === "assignment" ? FileText : Megaphone;

  return (
    <div className="activity-item">
      <div className="activity-icon">
        <Icon size={17} strokeWidth={1.7} />
      </div>

      <div className="activity-content">
        <p className="activity-class">{item.className}</p>

        <h4>
          {item.type === "assignment" && "Bài tập: "}

          {item.title}
        </h4>

        {item.preview && <p className="activity-preview">{item.preview}</p>}

        {item.type === "assignment" && item.dueDate && (
          <p className="activity-deadline">
            Hạn nộp: {formatDeadline(item.dueDate)}
          </p>
        )}

        <span className="activity-time">{timeAgo(item.createdAt, now)}</span>
      </div>
    </div>
  );
});

const DeadlineItem = memo(function DeadlineItem({ assignment, now }) {
  const status = getDeadlineStatus(assignment.dueDate, now);

  return (
    <div className={`deadline-item ${status}`}>
      <div className="deadline-icon">
        <Calendar size={19} strokeWidth={1.7} />
      </div>

      <div className="deadline-content">
        <h4>{assignment.title}</h4>

        <p>{assignment.className}</p>

        <span className="deadline-date">
          {formatDeadline(assignment.dueDate)}
        </span>
      </div>
    </div>
  );
});

export default function Home() {
  const { user, token } = useContext(AuthContext);

  const authToken = token || localStorage.getItem("token");

  const { data, isLoading, isError, isFetching, refetch } = useDashboard();

  const { schedulePrefetch, cancelPrefetch } = useClassroomPrefetch(
    user?.id,
    authToken,
  );

  const now = useMinuteClock();

  const myClasses = data?.classrooms ?? EMPTY_LIST;

  const feedItems = useMemo(
    () => getDashboardActivities(data).slice(0, 4),
    [data],
  );

  const deadlines = useMemo(() => getDashboardDeadlines(data, 5), [data, now]);

  const loading = isLoading;

  const error = isError && !data ? "Không thể tải dữ liệu trang chủ." : "";

  const activityError = isError && Boolean(data);

  const userName = user?.fullName || "Người dùng";

  const isTeacher = user?.role?.toLowerCase() === "teacher";

  const classActionPath = isTeacher ? "/create-class" : "/join-class";

  const classActionLabel = isTeacher ? "Tạo lớp học" : "Tham gia lớp";

  return (
    <div className="home-page">
      <header className="page-header">
        <div className="page-heading">
          <h1>Trang chủ</h1>

          <p>
            {getGreeting(now)}, {userName}.
          </p>
        </div>

        <div className="page-date">
          <Calendar size={16} strokeWidth={1.7} />

          <span>{pageDateFormatter.format(now)}</span>
        </div>
      </header>

      <div className="dashboard-layout">
        <section className="classrooms-section">
          <div className="section-heading">
            <div>
              <h2>Lớp học của tôi</h2>

              <p>
                {loading
                  ? "Đang tải danh sách..."
                  : error
                    ? "Danh sách lớp học chưa khả dụng"
                    : `${myClasses.length} lớp học`}
              </p>
            </div>

            <Link to={classActionPath} className="primary-button">
              {isTeacher ? (
                <Plus size={17} strokeWidth={1.8} />
              ) : (
                <LogIn size={17} strokeWidth={1.8} />
              )}

              <span>{classActionLabel}</span>
            </Link>
          </div>

          {activityError && (
            <p className="panel-empty error-state">
              Không thể cập nhật dữ liệu mới nhất. Đang hiển thị dữ liệu đã tải
              trước đó.
            </p>
          )}

          {loading ? (
            <div className="empty-state">
              <p>Đang tải lớp học...</p>
            </div>
          ) : error ? (
            <div className="empty-state error-state">
              <p>{error}</p>

              <button
                type="button"
                className="primary-button"
                disabled={isFetching}
                onClick={() => refetch()}
              >
                {isFetching ? "Đang tải lại..." : "Thử lại"}
              </button>
            </div>
          ) : myClasses.length === 0 ? (
            <div className="empty-state">
              <BookOpen size={32} strokeWidth={1.3} />

              <h3>Chưa có lớp học</h3>

              <p>
                {isTeacher
                  ? "Tạo lớp học để bắt đầu giảng dạy."
                  : "Tham gia lớp học bằng mã lớp của giáo viên."}
              </p>

              <Link to={classActionPath} className="text-link">
                {classActionLabel}
              </Link>
            </div>
          ) : (
            <div className="classrooms-grid">
              {myClasses.map((classroom) => (
                <ClassroomCard
                  key={classroom.id}
                  classroom={classroom}
                  schedulePrefetch={schedulePrefetch}
                  cancelPrefetch={cancelPrefetch}
                />
              ))}
            </div>
          )}
        </section>

        <aside className="dashboard-aside">
          <section className="dashboard-panel">
            <div className="panel-header">
              <h2>
                <Bell size={17} strokeWidth={1.7} />
                Thông báo gần đây
              </h2>

              <Link to="/notifications" className="text-link">
                Xem tất cả
              </Link>
            </div>

            <div className="panel-body">
              {loading ? (
                <p className="panel-empty">Đang tải thông báo...</p>
              ) : (
                <>
                  {error && (
                    <p className="panel-empty error-state">
                      Không thể tải thông báo.
                    </p>
                  )}

                  {activityError && (
                    <p className="panel-empty error-state">
                      Thông báo chưa được cập nhật.
                    </p>
                  )}

                  {!activityError && !error && !feedItems.length && (
                    <p className="panel-empty">Chưa có thông báo mới.</p>
                  )}

                  {feedItems.map((item) => (
                    <ActivityItem
                      key={`${item.classId}-${item.type}-${item.id}`}
                      item={item}
                      now={now}
                    />
                  ))}
                </>
              )}
            </div>
          </section>

          <section className="dashboard-panel">
            <div className="panel-header">
              <h2>
                <Clock size={17} strokeWidth={1.7} />
                Thời hạn bài tập
              </h2>
            </div>

            <div className="panel-body">
              {loading ? (
                <p className="panel-empty">Đang tải bài tập...</p>
              ) : (
                <>
                  {error && (
                    <p className="panel-empty error-state">
                      Không thể tải dữ liệu bài tập.
                    </p>
                  )}

                  {activityError && (
                    <p className="panel-empty error-state">
                      Dữ liệu bài tập chưa được cập nhật.
                    </p>
                  )}

                  {!activityError && !error && !deadlines.length && (
                    <p className="panel-empty">Không có bài tập sắp hết hạn.</p>
                  )}

                  {deadlines.map((assignment) => (
                    <DeadlineItem
                      key={`${assignment.classId}-${assignment.id}`}
                      assignment={assignment}
                      now={now}
                    />
                  ))}
                </>
              )}
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}
