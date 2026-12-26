import { useContext, useEffect, useState } from "react";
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
import { API_BASE_URL } from "../../config/api";
import { safeFetch } from "../../config/fetchHelper";

import "./Home.scss";

function parseDate(value) {
  if (!value) return null;

  const normalized = /(?:Z|[+-]\d{2}:\d{2})$/i.test(value)
    ? value
    : `${value}Z`;

  const date = new Date(normalized);

  return Number.isNaN(date.getTime()) ? null : date;
}

function formatDate(value) {
  const date = parseDate(value);

  if (!date) return "";

  return date.toLocaleDateString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

function timeAgo(value) {
  const date = parseDate(value);

  if (!date) return "";

  const minutes = Math.floor((Date.now() - date.getTime()) / 60000);

  if (minutes < 1) return "Vừa xong";
  if (minutes < 60) return `${minutes} phút trước`;

  const hours = Math.floor(minutes / 60);

  if (hours < 24) return `${hours} giờ trước`;

  return formatDate(value);
}

function formatDeadline(value) {
  const date = parseDate(value);

  if (!date) return "Chưa có thời hạn";

  return date.toLocaleString("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

function getDeadlineStatus(value) {
  const date = parseDate(value);

  if (!date) return "";

  const hours = (date.getTime() - Date.now()) / 3600000;

  if (hours < 0) return "expired";
  if (hours < 24) return "urgent";
  if (hours < 72) return "soon";

  return "normal";
}

function getGreeting() {
  const hour = new Date().getHours();

  if (hour < 12) return "Chào buổi sáng";
  if (hour < 18) return "Chào buổi chiều";

  return "Chào buổi tối";
}

function ClassroomCard({ classroom }) {
  const isTeacher = classroom.role?.toLowerCase() === "teacher";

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
        <Link to={`/class/${classroom.id}`} className="classroom-name">
          {classroom.name}
        </Link>

        <p className="classroom-code">Mã lớp: {classroom.classCode || "—"}</p>

        <p className="classroom-description">
          {classroom.description || "Chưa có mô tả lớp học."}
        </p>
      </div>

      <div className="classroom-footer">
        <Link to={`/class/${classroom.id}`} className="classroom-link">
          Vào lớp học
          <ArrowRight size={15} strokeWidth={1.7} />
        </Link>
      </div>
    </article>
  );
}

function ActivityItem({ item }) {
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

        <span className="activity-time">{timeAgo(item.createdAt)}</span>
      </div>
    </div>
  );
}

function DeadlineItem({ assignment }) {
  const status = getDeadlineStatus(assignment.dueDate);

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
}

export default function Home() {
  const { user } = useContext(AuthContext);

  const [myClasses, setMyClasses] = useState([]);
  const [feedItems, setFeedItems] = useState([]);
  const [deadlines, setDeadlines] = useState([]);

  const [loading, setLoading] = useState(true);
  const [loadingActivity, setLoadingActivity] = useState(true);
  const [error, setError] = useState("");
  const [activityError, setActivityError] = useState(false);

  const token = localStorage.getItem("token");

  const userName =
    user?.fullName || localStorage.getItem("user_name") || "Người dùng";

  const isTeacher = (user?.role || user?.Role)?.toLowerCase() === "teacher";

  useEffect(() => {
    let active = true;

    const fetchDashboard = async () => {
      try {
        if (!token) {
          if (active) {
            setMyClasses([]);
            setFeedItems([]);
            setDeadlines([]);
            setError("");
            setActivityError(false);
          }
          return;
        }

        setLoading(true);
        setLoadingActivity(true);
        setError("");
        setActivityError(false);

        const headers = {
          Authorization: `Bearer ${token}`,
        };

        const response = await safeFetch(`${API_BASE_URL}/api/classroom/my`, {
          headers,
        });

        if (!active) return;

        if (!response.ok) {
          setError("Không thể tải danh sách lớp học.");
          setMyClasses([]);
          setFeedItems([]);
          setDeadlines([]);
          return;
        }

        const classes = Array.isArray(response.data) ? response.data : [];

        setMyClasses(classes);
        setLoading(false);

        const results = await Promise.all(
          classes
            .filter((cls) => cls.id)
            .map(async (cls) => {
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

        const activities = [];
        const upcomingAssignments = [];

        let hasActivityError = false;

        results.forEach((result) => {
          const { classroom, announcements, assignments } = result;

          if (!announcements.ok || !assignments.ok) {
            hasActivityError = true;
          }

          if (announcements.ok && Array.isArray(announcements.data)) {
            announcements.data.forEach((item) => {
              activities.push({
                id: item.id,
                type: "announcement",
                classId: classroom.id,
                className: classroom.name,
                title: item.title,
                preview: item.content,
                createdAt: item.createdAt,
              });
            });
          }

          if (assignments.ok && Array.isArray(assignments.data)) {
            assignments.data.forEach((item) => {
              activities.push({
                id: item.id,
                type: "assignment",
                classId: classroom.id,
                className: classroom.name,
                title: item.title,
                preview: item.description,
                createdAt: item.createdAt,
                dueDate: item.dueDate,
              });

              upcomingAssignments.push({
                ...item,
                classId: classroom.id,
                className: classroom.name,
              });
            });
          }
        });

        activities.sort(
          (a, b) =>
            (parseDate(b.createdAt)?.getTime() || 0) -
            (parseDate(a.createdAt)?.getTime() || 0),
        );

        const upcoming = upcomingAssignments
          .filter(
            (item) => (parseDate(item.dueDate)?.getTime() || 0) > Date.now(),
          )
          .sort((a, b) => parseDate(a.dueDate) - parseDate(b.dueDate))
          .slice(0, 5);

        setFeedItems(activities);
        setDeadlines(upcoming);
        setActivityError(hasActivityError);
      } catch (error) {
        console.error("home:", error);

        if (active) {
          setError("Đã xảy ra lỗi khi tải dữ liệu.");
        }
      } finally {
        if (active) {
          setLoading(false);
          setLoadingActivity(false);
        }
      }
    };

    fetchDashboard();

    return () => {
      active = false;
    };
  }, [token]);

  return (
    <div className="home-page">
      <header className="page-header">
        <div className="page-heading">
          <h1>Trang chủ</h1>

          <p>
            {getGreeting()}, {userName}.
          </p>
        </div>

        <div className="page-date">
          <Calendar size={16} strokeWidth={1.7} />

          <span>
            {new Date().toLocaleDateString("vi-VN", {
              weekday: "long",
              day: "numeric",
              month: "long",
              year: "numeric",
            })}
          </span>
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

            <Link
              to={isTeacher ? "/create-class" : "/join-class"}
              className="primary-button"
            >
              {isTeacher ? (
                <Plus size={17} strokeWidth={1.8} />
              ) : (
                <LogIn size={17} strokeWidth={1.8} />
              )}

              <span>{isTeacher ? "Tạo lớp học" : "Tham gia lớp"}</span>
            </Link>
          </div>

          {loading ? (
            <div className="empty-state">
              <p>Đang tải lớp học...</p>
            </div>
          ) : error ? (
            <div className="empty-state error-state">
              <p>{error}</p>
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

              <Link
                to={isTeacher ? "/create-class" : "/join-class"}
                className="text-link"
              >
                {isTeacher ? "Tạo lớp học" : "Tham gia lớp"}
              </Link>
            </div>
          ) : (
            <div className="classrooms-grid">
              {myClasses.map((classroom) => (
                <ClassroomCard key={classroom.id} classroom={classroom} />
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
              {loadingActivity ? (
                <p className="panel-empty">Đang tải thông báo...</p>
              ) : (
                <>
                  {(activityError || error) && (
                    <p className="panel-empty error-state">
                      Một số thông báo chưa tải được.
                    </p>
                  )}

                  {!activityError && !error && !feedItems.length && (
                    <p className="panel-empty">Chưa có thông báo mới.</p>
                  )}

                  {feedItems.slice(0, 4).map((item) => (
                    <ActivityItem
                      key={`${item.classId}-${item.type}-${item.id}`}
                      item={item}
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
              {loadingActivity ? (
                <p className="panel-empty">Đang tải bài tập...</p>
              ) : (
                <>
                  {(activityError || error) && (
                    <p className="panel-empty error-state">
                      Một số dữ liệu bài tập chưa tải được.
                    </p>
                  )}

                  {!activityError && !error && !deadlines.length && (
                    <p className="panel-empty">Không có bài tập sắp hết hạn.</p>
                  )}

                  {deadlines.map((assignment) => (
                    <DeadlineItem
                      key={`${assignment.classId}-${assignment.id}`}
                      assignment={assignment}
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
