import {
  memo,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { useQuery, useQueryClient } from "@tanstack/react-query";

import { Link } from "react-router-dom";

import {
  Plus,
  LogIn,
  BookOpen,
  Bell,
  Clock,
  Calendar,
  ArrowRight,
  Megaphone,
  MapPin,
  LayoutGrid,
  List,
} from "lucide-react";

import { AuthContext } from "../../contexts/AuthContext";
import { useDashboard } from "../../hooks/useDashboard";
import { API_BASE_URL } from "../../config/api";

import {
  parseDashboardDate,
  getDashboardActivities,
  getDashboardDeadlines,
} from "../../utils/dashboardUtils";

import { calendarApi } from "../Calendar/calendarApi";

import {
  dateKey,
  dayStart,
  shiftDay,
  formatEventTime,
} from "../Calendar/calendarDate";

import "./Home.scss";

const EMPTY_LIST = [];
const TIME_ZONE = "Asia/Ho_Chi_Minh";
const PREFETCH_DELAY = 250;

const dateFormatter = new Intl.DateTimeFormat("vi-VN", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  timeZone: TIME_ZONE,
});

const deadlineFormatter = new Intl.DateTimeFormat("vi-VN", {
  hour: "2-digit",
  minute: "2-digit",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  timeZone: TIME_ZONE,
});

const pageDateFormatter = new Intl.DateTimeFormat("vi-VN", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: TIME_ZONE,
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

  return hours < 24 ? `${hours} giờ trước` : dateFormatter.format(date);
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
  const hour = new Date(now + 7 * 3600000).getUTCHours();

  if (hour < 12) return "Chào buổi sáng";
  if (hour < 18) return "Chào buổi chiều";

  return "Chào buổi tối";
}

function useMinuteClock() {
  const [now, setNow] = useState(Date.now);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(Date.now());
    }, 60000);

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

      if (!userId || !token || !classroomId || navigator.connection?.saveData) {
        return;
      }

      const id = String(classroomId);

      timerRef.current = window.setTimeout(() => {
        timerRef.current = null;

        if (
          queryClient.isFetching({
            queryKey: ["classroom-detail", userId],
          }) > 0
        ) {
          return;
        }

        void queryClient.prefetchQuery({
          queryKey: ["classroom-detail", userId, id],

          staleTime: 60000,

          gcTime: 300000,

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
  const isTeacher = String(classroom.role).toLowerCase() === "teacher";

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
          <BookOpen size={22} strokeWidth={1.7} />
        </div>

        <span className="classroom-role">
          {isTeacher ? "Giáo viên" : "Học sinh"}
        </span>
      </div>

      <div className="classroom-body">
        <Link to={path} className="classroom-name" {...linkEvents}>
          {classroom.name}
        </Link>

        <p className="classroom-code">
          Mã lớp: <strong>{classroom.classCode || "—"}</strong>
        </p>

        <p className="classroom-description">
          {classroom.description || "Chưa có mô tả lớp học."}
        </p>
      </div>

      <div className="classroom-footer">
        <Link to={path} className="classroom-link" {...linkEvents}>
          Vào lớp học
          <ArrowRight size={15} />
        </Link>
      </div>
    </article>
  );
});

function Panel({ title, icon: Icon, to, children }) {
  return (
    <section className="dashboard-panel">
      <header className="panel-header">
        <h2>
          <Icon size={18} strokeWidth={1.8} />
          {title}
        </h2>

        {to && (
          <Link to={to} className="text-link">
            Xem tất cả
            <ArrowRight size={13} />
          </Link>
        )}
      </header>

      <div className="panel-body">{children}</div>
    </section>
  );
}

function ScheduleItem({ event, now }) {
  const start = Date.parse(event.startAtUtc);
  const end = Date.parse(event.endAtUtc);

  const status = now >= end ? "ended" : now >= start ? "ongoing" : "upcoming";

  const labels = {
    ended: "Đã kết thúc",
    ongoing: "Đang diễn ra",
    upcoming: "Sắp diễn ra",
  };

  return (
    <Link to="/calendar" className="schedule-item">
      <span className="schedule-time">{formatEventTime(event)}</span>

      <span className={`schedule-status ${status}`}>{labels[status]}</span>

      <strong className="schedule-class">{event.classroomName}</strong>

      <span className="schedule-title">{event.title}</span>

      {event.location && (
        <span className="schedule-location">
          <MapPin size={14} />
          {event.location}
        </span>
      )}
    </Link>
  );
}

const ActivityItem = memo(function ActivityItem({ item, now }) {
  const path = item.classId ? `/class/${item.classId}` : "/notifications";

  return (
    <Link to={path} className="activity-item">
      <div className="activity-icon">
        <Megaphone size={17} strokeWidth={1.7} />
      </div>

      <div className="activity-content">
        <p className="activity-class">{item.className}</p>

        <h4>{item.title || "Thông báo lớp"}</h4>

        {item.preview && <p className="activity-preview">{item.preview}</p>}

        <span className="activity-time">{timeAgo(item.createdAt, now)}</span>
      </div>
    </Link>
  );
});

const DeadlineItem = memo(function DeadlineItem({ assignment, now }) {
  const status = getDeadlineStatus(assignment.dueDate, now);

  return (
    <Link
      to={`/assignment/${assignment.id}`}
      className={`deadline-item ${status}`}
    >
      <div className="deadline-icon">
        <Calendar size={18} strokeWidth={1.7} />
      </div>

      <div className="deadline-content">
        <h4>{assignment.title}</h4>

        <p>{assignment.className}</p>

        <span className="deadline-date">
          Hạn nộp: {formatDeadline(assignment.dueDate)}
        </span>
      </div>
    </Link>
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

  const [view, setView] = useState("grid");

  const now = useMinuteClock();

  const today = dateKey(now);

  const schedule = useQuery({
    queryKey: ["class-calendar", user?.id, "home", today],

    queryFn: ({ signal }) =>
      calendarApi.list(
        authToken,
        dayStart(today),
        dayStart(shiftDay(today, 1)),
        signal,
      ),

    enabled: Boolean(authToken && user?.id),

    staleTime: 30000,

    retry: false,
  });

  const schedules = useMemo(() => {
    return [...(schedule.data?.events ?? EMPTY_LIST)].sort((a, b) => {
      const endedA = Number(Date.parse(a.endAtUtc) <= now);

      const endedB = Number(Date.parse(b.endAtUtc) <= now);

      return (
        endedA - endedB || Date.parse(a.startAtUtc) - Date.parse(b.startAtUtc)
      );
    });
  }, [schedule.data, now]);

  const myClasses = data?.classrooms ?? EMPTY_LIST;

  const feedItems = useMemo(
    () =>
      getDashboardActivities(data)
        .filter((item) => item.type !== "assignment")
        .slice(0, 3),
    [data],
  );

  const deadlines = useMemo(
    () =>
      getDashboardDeadlines(data, 5)
        .filter(
          (item) => (parseDashboardDate(item.dueDate)?.getTime() ?? 0) >= now,
        )
        .slice(0, 3),
    [data, now],
  );

  const error = isError && !data;

  const stale = isError && Boolean(data);

  const isTeacher = String(user?.role).toLowerCase() === "teacher";

  const classActionPath = isTeacher ? "/create-class" : "/join-class";

  const classActionLabel = isTeacher ? "Tạo lớp học" : "Tham gia lớp";

  return (
    <div className="home-page">
      <header className="page-header">
        <div className="page-heading">
          <h1>Trang chủ</h1>

          <p>
            {getGreeting(now)},{" "}
            <strong>{user?.fullName || "Người dùng"}</strong>.
          </p>
        </div>

        <div className="page-date">
          <Calendar size={17} strokeWidth={1.7} />

          <span>{pageDateFormatter.format(now)}</span>
        </div>
      </header>

      <div className="dashboard-layout">
        <section className="classrooms-section">
          <div className="section-heading">
            <div>
              <h2>Lớp học của tôi</h2>

              <p>
                {isLoading
                  ? "Đang tải..."
                  : error
                    ? "Chưa tải được lớp học"
                    : `${myClasses.length} lớp học`}
              </p>
            </div>

            <div className="classroom-controls">
              {myClasses.length > 0 && (
                <div className="view-toggle" aria-label="Kiểu hiển thị lớp học">
                  <button
                    type="button"
                    aria-label="Dạng lưới"
                    title="Dạng lưới"
                    className={view === "grid" ? "active" : ""}
                    aria-pressed={view === "grid"}
                    onClick={() => setView("grid")}
                  >
                    <LayoutGrid size={16} />
                  </button>

                  <button
                    type="button"
                    aria-label="Dạng danh sách"
                    title="Dạng danh sách"
                    className={view === "list" ? "active" : ""}
                    aria-pressed={view === "list"}
                    onClick={() => setView("list")}
                  >
                    <List size={18} />
                  </button>
                </div>
              )}

              <Link to={classActionPath} className="primary-button">
                {isTeacher ? <Plus size={17} /> : <LogIn size={17} />}

                {classActionLabel}
              </Link>
            </div>
          </div>

          {stale && (
            <p className="home-warning" role="status">
              Chưa thể cập nhật dữ liệu mới. Đang hiển thị dữ liệu đã tải.
            </p>
          )}

          {isLoading ? (
            <div className="empty-state" role="status">
              <p>Đang tải lớp học...</p>
            </div>
          ) : error ? (
            <div className="empty-state error-state">
              <p>Không thể tải dữ liệu trang chủ.</p>

              <button
                type="button"
                className="primary-button"
                disabled={isFetching}
                onClick={() => refetch()}
              >
                {isFetching ? "Đang tải lại..." : "Thử lại"}
              </button>
            </div>
          ) : !myClasses.length ? (
            <div className="empty-state">
              <BookOpen size={34} strokeWidth={1.5} />

              <h3>Chưa có lớp học</h3>

              <p>
                {isTeacher
                  ? "Tạo lớp học để bắt đầu giảng dạy."
                  : "Tham gia lớp học bằng mã lớp của giáo viên."}
              </p>

              <Link to={classActionPath} className="primary-button">
                {classActionLabel}
              </Link>
            </div>
          ) : (
            <div
              className={`classrooms-grid ${
                view === "list" ? "list-view" : ""
              }`}
            >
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
          <Panel title="Lịch học hôm nay" icon={Calendar} to="/calendar">
            {schedule.isError && (
              <p className="panel-empty error-state">
                Không thể cập nhật lịch học.{" "}
                <button
                  className="text-link retry-link"
                  disabled={schedule.isFetching}
                  type="button"
                  onClick={() => schedule.refetch()}
                >
                  Thử lại
                </button>
              </p>
            )}

            {schedule.isPending ? (
              <p className="panel-empty" role="status">
                Đang tải lịch học...
              </p>
            ) : !schedules.length && !schedule.isError ? (
              <p className="panel-empty">Không có buổi học hôm nay.</p>
            ) : (
              schedules
                .slice(0, 3)
                .map((event) => (
                  <ScheduleItem key={event.id} event={event} now={now} />
                ))
            )}

            {schedules.length > 3 && (
              <Link to="/calendar" className="panel-more">
                Còn {schedules.length - 3} buổi học
                <ArrowRight size={14} />
              </Link>
            )}
          </Panel>

          <Panel title="Bài tập sắp đến hạn" icon={Clock}>
            {isLoading ? (
              <p className="panel-empty" role="status">
                Đang tải bài tập...
              </p>
            ) : error ? (
              <p className="panel-empty error-state">Không thể tải bài tập.</p>
            ) : !deadlines.length ? (
              <p className="panel-empty">Không có bài tập sắp đến hạn.</p>
            ) : (
              deadlines.map((assignment) => (
                <DeadlineItem
                  key={`${assignment.classId}-${assignment.id}`}
                  assignment={assignment}
                  now={now}
                />
              ))
            )}
          </Panel>

          <Panel title="Thông báo gần đây" icon={Bell} to="/notifications">
            {isLoading ? (
              <p className="panel-empty" role="status">
                Đang tải thông báo...
              </p>
            ) : error ? (
              <p className="panel-empty error-state">
                Không thể tải thông báo.
              </p>
            ) : !feedItems.length ? (
              <p className="panel-empty">Chưa có thông báo mới.</p>
            ) : (
              feedItems.map((item) => (
                <ActivityItem
                  key={`${item.classId}-${item.id}`}
                  item={item}
                  now={now}
                />
              ))
            )}
          </Panel>
        </aside>
      </div>
    </div>
  );
}
