import { useState, useMemo, useContext, useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useParams, Link } from "react-router-dom";
import {
  ArrowLeft,
  ClipboardList,
  Users,
  Megaphone,
  MessageSquare,
  Copy,
  Plus,
  Pencil,
  Trash2,
  Clock,
  CheckCircle,
  AlertCircle,
  User,
} from "lucide-react";

import { AuthContext } from "../../contexts/AuthContext";
import { API_BASE_URL } from "../../config/api";
import { safeFetch } from "../../config/fetchHelper";

import CreateAssignmentModal from "../CreateAssignmentModal/CreateAssignmentModal";
import EditAssignmentModal from "../EditAssignmentModal/EditAssignmentModal";
import CommentSection from "../CommentSection/CommentSection";
import ClassroomBanner from "../../components/Classroom/ClassroomBanner/ClassroomBanner";

import "./ClassDetail.scss";

const tabs = [
  { id: "stream", label: "Bảng tin", icon: Megaphone },
  { id: "classwork", label: "Bài tập", icon: ClipboardList },
  { id: "people", label: "Mọi người", icon: Users },
];

const EMPTY_LIST = [];

const classroomKeys = {
  detail: (userId, classroomId) => ["classroom-detail", userId, classroomId],

  announcements: (userId, classroomId) => [
    "classroom-announcements",
    userId,
    classroomId,
  ],
};

const queryOptions = {
  staleTime: 60_000,
  gcTime: 300_000,
  retry: false,
  refetchOnWindowFocus: false,
};

async function fetchJson(path, token, signal) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
    signal,
  });

  if (response.status === 401) {
    throw new Error("Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.");
  }

  if (response.status === 403 || response.status === 404) {
    throw new Error("Không tìm thấy dữ liệu hoặc bạn không có quyền truy cập.");
  }

  if (!response.ok) {
    throw new Error("Không thể tải dữ liệu. Vui lòng thử lại.");
  }

  return response.json();
}

function useClassroomDetail(userId, classroomId, token) {
  return useQuery({
    ...queryOptions,

    queryKey: classroomKeys.detail(userId, classroomId),

    enabled: Boolean(userId && classroomId && token),

    queryFn: async ({ signal }) => {
      const data = await fetchJson(
        `/api/classroom/${classroomId}`,
        token,
        signal,
      );

      if (!data || !data.id) {
        throw new Error("Dữ liệu lớp học không hợp lệ.");
      }

      return data;
    },
  });
}

function useClassroomAnnouncements(userId, classroomId, token, enabled) {
  return useQuery({
    ...queryOptions,

    queryKey: classroomKeys.announcements(userId, classroomId),

    enabled: Boolean(userId && classroomId && token && enabled),

    queryFn: async ({ signal }) => {
      const data = await fetchJson(
        `/api/announcement/class/${classroomId}`,
        token,
        signal,
      );

      if (!Array.isArray(data)) {
        throw new Error("Dữ liệu thông báo không hợp lệ.");
      }

      return data;
    },
  });
}

function formatDate(value) {
  if (!value) return "Chưa xác định";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Chưa xác định";
  }

  return date.toLocaleDateString("vi-VN");
}

function SubmissionBadge({ status }) {
  const statuses = {
    submitted: {
      icon: CheckCircle,
      label: "Đã nộp",
      className: "badge-submitted",
    },

    late: {
      icon: AlertCircle,
      label: "Nộp muộn",
      className: "badge-late",
    },

    missing: {
      icon: Clock,
      label: "Chưa nộp",
      className: "badge-missing",
    },
  };

  const item = statuses[status] || statuses.missing;

  const Icon = item.icon;

  return (
    <span className={`submission-badge ${item.className}`}>
      <Icon size={14} strokeWidth={1.7} />

      {item.label}
    </span>
  );
}

function ClassroomHeader({ classData, isTeacher }) {
  const [copyMessage, setCopyMessage] = useState("");

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(classData.classCode);

      setCopyMessage("Đã sao chép");
    } catch {
      setCopyMessage("Không thể sao chép");
    }
  };

  return (
    <header className="classroom-page-header">
      <Link to="/" className="back-link">
        <ArrowLeft size={16} strokeWidth={1.7} />
        Danh sách lớp học
      </Link>

      <div className="classroom-cover">
        <ClassroomBanner
          bannerUrl={classData.bannerUrl}
          height={240}
          className="classroom-detail-banner"
        >
          <div className="classroom-cover-info">
            <h1>{classData.name}</h1>

            <p>Giáo viên: {classData.teacherName || "Chưa xác định"}</p>
          </div>

          <span className="classroom-cover-role">
            {isTeacher ? "Giáo viên" : "Học sinh"}
          </span>
        </ClassroomBanner>
      </div>

      {classData.description && (
        <p className="classroom-description">{classData.description}</p>
      )}

      <div className="classroom-summary">
        {isTeacher && classData.classCode && (
          <div className="summary-item">
            <span>Mã lớp:</span>

            <strong>{classData.classCode}</strong>

            <button
              type="button"
              className="copy-button"
              title="Sao chép mã lớp"
              aria-label="Sao chép mã lớp"
              onClick={handleCopy}
            >
              <Copy size={14} />
            </button>

            <small aria-live="polite">{copyMessage}</small>
          </div>
        )}

        <div className="summary-item">
          <Users size={15} strokeWidth={1.7} />
          {classData.studentCount ?? classData.students?.length ?? 0} học sinh
        </div>

        <div className="summary-item">
          <ClipboardList size={15} strokeWidth={1.7} />
          {classData.assignments?.length || 0} bài tập
        </div>
      </div>
    </header>
  );
}

function AnnouncementComposer({ classroomId, headers, onAnnouncementPosted }) {
  const [content, setContent] = useState("");
  const [posting, setPosting] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!content.trim() || posting) return;

    setPosting(true);
    setError("");

    try {
      const response = await safeFetch(`${API_BASE_URL}/api/announcement`, {
        method: "POST",
        headers,

        body: JSON.stringify({
          title: "Thông báo lớp",
          content: content.trim(),
          classroomId,
        }),
      });

      if (!response.ok) {
        setError("Không thể đăng thông báo.");
        return;
      }

      await onAnnouncementPosted(response.data);

      setContent("");
    } catch {
      setError("Đã xảy ra lỗi khi đăng thông báo.");
    } finally {
      setPosting(false);
    }
  };

  return (
    <form className="announcement-form" onSubmit={handleSubmit}>
      <div className="panel-heading">
        <h3>Đăng thông báo</h3>
      </div>

      <div className="announcement-form-body">
        <textarea
          aria-label="Nội dung thông báo"
          placeholder="Nhập nội dung thông báo cho lớp học..."
          value={content}
          onChange={(event) => setContent(event.target.value)}
          rows={4}
        />

        {error && <p className="error-message">{error}</p>}

        <div className="form-actions">
          <button
            type="button"
            className="secondary-button"
            disabled={posting}
            onClick={() => {
              setContent("");
              setError("");
            }}
          >
            Hủy
          </button>

          <button
            type="submit"
            className="primary-button"
            disabled={!content.trim() || posting}
          >
            {posting ? "Đang đăng..." : "Đăng thông báo"}
          </button>
        </div>
      </div>
    </form>
  );
}

function FeedItem({ item, type, classroomId, teacherName }) {
  const [openComments, setOpenComments] = useState(false);

  const [loadedCount, setCommentCount] = useState(null);

  const commentCount = loadedCount ?? item.commentCount ?? null;

  const isAssignment = type === "assignment";

  const Icon = isAssignment ? ClipboardList : Megaphone;

  return (
    <article className="feed-item">
      <div className="feed-item-header">
        <div className="feed-icon">
          <Icon size={20} strokeWidth={1.6} />
        </div>

        <div className="feed-meta">
          <strong>{teacherName || "Giáo viên"}</strong>

          <span>
            {isAssignment ? "Bài tập" : "Thông báo"}

            {" · "}

            {formatDate(item.createdAt)}
          </span>
        </div>
      </div>

      <div className="feed-item-body">
        {isAssignment ? (
          <>
            <Link to={`/assignment/${item.id}`} className="assignment-title">
              {item.title}
            </Link>

            {item.description && <p>{item.description}</p>}

            <div className="feed-deadline">
              <Clock size={14} />
              Hạn nộp: {formatDate(item.dueDate)}
            </div>
          </>
        ) : (
          <>
            {item.title && <h3>{item.title}</h3>}

            <p>{item.content}</p>
          </>
        )}
      </div>

      <div className="feed-item-footer">
        <button
          type="button"
          className="comment-button"
          aria-expanded={openComments}
          onClick={() => setOpenComments((previous) => !previous)}
        >
          <MessageSquare size={15} strokeWidth={1.7} />

          {openComments
            ? "Ẩn nhận xét"
            : commentCount > 0
              ? `${commentCount} nhận xét`
              : commentCount === 0
                ? "Thêm nhận xét"
                : "Nhận xét"}
        </button>
      </div>

      {openComments && (
        <div className="comment-area">
          <CommentSection
            classroomId={classroomId}
            announcementId={!isAssignment ? item.id : undefined}
            assignmentId={isAssignment ? item.id : undefined}
            onCountChange={setCommentCount}
          />
        </div>
      )}
    </article>
  );
}

function Stream({
  classData,
  announcements,
  classroomId,
  isTeacher,
  headers,
  announcementsLoading,
  announcementsError,
  onRetryAnnouncements,
  onAnnouncementPosted,
}) {
  const assignments = classData.assignments ?? EMPTY_LIST;

  const items = useMemo(
    () =>
      [
        ...announcements.map((item) => ({
          ...item,
          type: "announcement",
        })),

        ...assignments.map((item) => ({
          ...item,
          type: "assignment",
        })),
      ].sort(
        (a, b) =>
          (Date.parse(b.createdAt) || 0) - (Date.parse(a.createdAt) || 0),
      ),
    [announcements, assignments],
  );

  const upcoming = assignments
    .filter((item) => new Date(item.dueDate) > new Date())
    .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate))
    .slice(0, 3);

  return (
    <div className="stream-layout">
      <section className="stream-main">
        {isTeacher && (
          <AnnouncementComposer
            classroomId={classroomId}
            headers={headers}
            onAnnouncementPosted={onAnnouncementPosted}
          />
        )}

        <div className="section-heading">
          <h2>Bảng tin lớp học</h2>

          <span>{items.length} bài đăng</span>
        </div>

        {announcementsLoading && (
          <p className="panel-empty" role="status">
            Đang tải thông báo...
          </p>
        )}

        {announcementsError && (
          <div className="page-error" role="alert">
            Không thể cập nhật thông báo.
            <button
              type="button"
              className="secondary-button"
              onClick={onRetryAnnouncements}
            >
              Thử lại
            </button>
          </div>
        )}

        {items.length === 0 && !announcementsLoading && !announcementsError && (
          <div className="empty-state">Chưa có thông báo hoặc bài tập nào.</div>
        )}

        {items.length > 0 && (
          <div className="feed-list">
            {items.map((item) => (
              <FeedItem
                key={`${item.type}-${item.id}`}
                item={item}
                type={item.type}
                classroomId={classroomId}
                teacherName={classData.teacherName}
              />
            ))}
          </div>
        )}
      </section>

      <aside className="stream-aside">
        <section className="information-panel">
          <div className="panel-heading">
            <h3>Thông tin lớp học</h3>
          </div>

          <dl className="information-list">
            <dt>Tên lớp</dt>

            <dd>{classData.name}</dd>

            <dt>Giáo viên phụ trách</dt>

            <dd>{classData.teacherName || "Chưa xác định"}</dd>

            <dt>Số học sinh</dt>

            <dd>{classData.studentCount ?? classData.students?.length ?? 0}</dd>

            <dt>Số bài tập</dt>

            <dd>{assignments.length}</dd>
          </dl>
        </section>

        <section className="information-panel">
          <div className="panel-heading">
            <h3>Bài tập sắp đến hạn</h3>
          </div>

          <div className="upcoming-list">
            {upcoming.map((item) => (
              <Link
                key={item.id}
                to={`/assignment/${item.id}`}
                className="upcoming-item"
              >
                <strong>{item.title}</strong>

                <span>Hạn nộp: {formatDate(item.dueDate)}</span>
              </Link>
            ))}

            {upcoming.length === 0 && (
              <p className="panel-empty">Không có bài tập sắp đến hạn.</p>
            )}
          </div>
        </section>
      </aside>
    </div>
  );
}

function Classwork({
  assignments,
  isTeacher,
  deletingId,
  onCreate,
  onEdit,
  onDelete,
}) {
  return (
    <section className="classwork-section">
      <div className="section-heading">
        <div>
          <h2>Danh sách bài tập</h2>

          <p>{assignments.length} bài tập</p>
        </div>

        {isTeacher && (
          <button type="button" className="primary-button" onClick={onCreate}>
            <Plus size={16} />
            Tạo bài tập
          </button>
        )}
      </div>

      {assignments.length === 0 ? (
        <div className="empty-state">Chưa có bài tập nào trong lớp học.</div>
      ) : (
        <div className="assignment-table-wrapper">
          <table className="assignment-table">
            <thead>
              <tr>
                <th>Tên bài tập</th>

                <th>Hạn nộp</th>

                <th>{isTeacher ? "Thao tác" : "Trạng thái"}</th>
              </tr>
            </thead>

            <tbody>
              {assignments.map((assignment) => (
                <tr key={assignment.id}>
                  <td>
                    <Link
                      to={`/assignment/${assignment.id}`}
                      className="assignment-name"
                    >
                      <ClipboardList size={18} strokeWidth={1.7} />

                      <span>{assignment.title}</span>
                    </Link>
                  </td>

                  <td>{formatDate(assignment.dueDate)}</td>

                  <td>
                    {isTeacher ? (
                      <div className="assignment-actions">
                        <button
                          type="button"
                          title="Sửa bài tập"
                          aria-label="Sửa bài tập"
                          onClick={() => onEdit(assignment)}
                        >
                          <Pencil size={16} />
                        </button>

                        <button
                          type="button"
                          className="delete-button"
                          title="Xóa bài tập"
                          aria-label="Xóa bài tập"
                          disabled={Boolean(deletingId)}
                          onClick={() => onDelete(assignment.id)}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    ) : (
                      <SubmissionBadge status={assignment.submissionStatus} />
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function PersonRow({ name, role, isCurrentUser }) {
  return (
    <div className="person-row">
      <div className="person-avatar">
        <User size={18} strokeWidth={1.6} />
      </div>

      <div className="person-info">
        <strong>
          {name || "Người dùng"}

          {isCurrentUser && <span> (Bạn)</span>}
        </strong>

        <small>{role}</small>
      </div>
    </div>
  );
}

function People({ classData, currentUserId, isTeacher, token }) {
  const PAGE_SIZE = 50;

  const [page, setPage] = useState(1);

  const peopleQuery = useQuery({
    ...queryOptions,

    queryKey: ["classroom-people", currentUserId, classData.id, page],

    enabled: Boolean(currentUserId && classData.id && token),

    staleTime: 0,

    refetchOnWindowFocus: true,

    queryFn: async ({ signal }) => {
      const data = await fetchJson(
        `/api/classroom/${classData.id}/people?page=${page}&pageSize=${PAGE_SIZE}`,
        token,
        signal,
      );

      if (
        !Array.isArray(data?.students) ||
        !Number.isInteger(data?.studentCount)
      ) {
        throw new Error("Dữ liệu thành viên không hợp lệ.");
      }

      return data;
    },
  });

  const people = peopleQuery.data;

  const students = people?.students ?? EMPTY_LIST;

  const studentCount = people?.studentCount ?? 0;

  const totalPages = Math.max(1, Math.ceil(studentCount / PAGE_SIZE));

  useEffect(() => {
    if (people && page > totalPages) {
      setPage(totalPages);
    }
  }, [people, page, totalPages]);

  return (
    <section className="people-section">
      <div className="people-group">
        <div className="section-heading">
          <h2>Giáo viên</h2>
        </div>

        <div className="people-list">
          <PersonRow
            name={people?.teacherName || classData.teacherName}
            role="Giáo viên phụ trách"
            isCurrentUser={
              (people?.teacherId || classData.teacherId) === currentUserId
            }
          />
        </div>
      </div>

      <div className="people-group">
        <div className="section-heading">
          <h2>{isTeacher ? "Học sinh" : "Bạn cùng lớp"}</h2>

          <div className="people-heading-actions">
            {!peopleQuery.isError && people && (
              <span>{studentCount} học sinh</span>
            )}

            {isTeacher && (
              <Link
                to={`/students?classroomId=${classData.id}`}
                className="secondary-button"
              >
                <Users size={15} />
                Quản lý học sinh
              </Link>
            )}
          </div>
        </div>

        <div className="people-list">
          {peopleQuery.isError ? (
            <div className="people-feedback" role="alert">
              <p>{peopleQuery.error?.message || "Không thể tải danh sách."}</p>

              <button
                type="button"
                className="secondary-button"
                onClick={() => peopleQuery.refetch()}
              >
                Thử lại
              </button>
            </div>
          ) : peopleQuery.isPending ? (
            <p className="panel-empty" role="status">
              Đang tải danh sách học sinh...
            </p>
          ) : studentCount === 0 ? (
            <p className="panel-empty">Chưa có học sinh.</p>
          ) : (
            students.map((student) => (
              <PersonRow
                key={student.id}
                name={student.fullName}
                role="Học sinh"
                isCurrentUser={student.id === currentUserId}
              />
            ))
          )}
        </div>

        {!peopleQuery.isError && people && (totalPages > 1 || page > 1) && (
          <div className="people-pagination">
            <button
              type="button"
              className="secondary-button"
              disabled={page <= 1 || peopleQuery.isFetching}
              onClick={() => setPage((previous) => previous - 1)}
            >
              Trang trước
            </button>

            <span>
              Trang {page} / {totalPages}
            </span>

            <button
              type="button"
              className="secondary-button"
              disabled={page >= totalPages || peopleQuery.isFetching}
              onClick={() => setPage((previous) => previous + 1)}
            >
              Trang sau
            </button>
          </div>
        )}
      </div>
    </section>
  );
}

function ClassDetailContent({ id, user, token }) {
  const queryClient = useQueryClient();

  const userId = user.id;

  const isTeacher = (user.role || user.Role)?.toLowerCase() === "teacher";

  const [activeTab, setActiveTab] = useState("stream");

  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  const [selectedAssignment, setSelectedAssignment] = useState(null);

  const [deletingId, setDeletingId] = useState(null);

  const [actionError, setActionError] = useState("");

  const detailQuery = useClassroomDetail(userId, id, token);

  const announcementsQuery = useClassroomAnnouncements(
    userId,
    id,
    token,
    activeTab === "stream",
  );

  const classData = detailQuery.data;

  const announcements = announcementsQuery.data ?? EMPTY_LIST;

  const detailKey = classroomKeys.detail(userId, id);

  const announcementsKey = classroomKeys.announcements(userId, id);

  const headers = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
  };

  const refreshDashboard = () =>
    queryClient.invalidateQueries({
      queryKey: ["dashboard", userId],
      exact: true,
    });

  const refreshAssignments = () => {
    void refreshDashboard();

    return queryClient.invalidateQueries({
      queryKey: detailKey,
      exact: true,
    });
  };

  const refreshAnnouncements = async (announcement) => {
    await queryClient.cancelQueries({
      queryKey: announcementsKey,
      exact: true,
    });

    if (announcement?.id && typeof announcement.content === "string") {
      queryClient.setQueryData(
        announcementsKey,

        (previous) =>
          Array.isArray(previous)
            ? [
                announcement,

                ...previous.filter((item) => item.id !== announcement.id),
              ]
            : previous,
      );
    }

    void refreshDashboard();

    void queryClient.invalidateQueries({
      queryKey: announcementsKey,
      exact: true,
    });
  };

  const handleDeleteAssignment = async (assignmentId) => {
    if (deletingId || !window.confirm("Bạn có chắc muốn xóa bài tập này?")) {
      return;
    }

    setDeletingId(assignmentId);
    setActionError("");

    try {
      const response = await safeFetch(
        `${API_BASE_URL}/api/assignment/${assignmentId}`,
        {
          method: "DELETE",
          headers,
        },
      );

      if (!response.ok) {
        const message =
          typeof response.data === "string"
            ? response.data
            : response.data?.message;

        throw new Error(message || "Không thể xóa bài tập.");
      }

      await queryClient.cancelQueries({
        queryKey: detailKey,
        exact: true,
      });

      queryClient.setQueryData(
        detailKey,

        (previous) =>
          previous
            ? {
                ...previous,

                assignments: (previous.assignments ?? EMPTY_LIST).filter(
                  (item) => item.id !== assignmentId,
                ),
              }
            : previous,
      );

      void refreshAssignments();
    } catch (error) {
      setActionError(error.message || "Không thể xóa bài tập.");
    } finally {
      setDeletingId(null);
    }
  };

  if (detailQuery.isLoading) {
    return (
      <div className="class-detail-page">
        <div className="empty-state">Đang tải lớp học...</div>
      </div>
    );
  }

  if (!classData) {
    return (
      <div className="class-detail-page">
        <div className="empty-state">
          <AlertCircle size={28} strokeWidth={1.5} />

          <h2>Không thể tải lớp học</h2>

          <p>{detailQuery.error?.message || "Không thể tải lớp học."}</p>

          <button
            type="button"
            className="secondary-button"
            onClick={() => detailQuery.refetch()}
          >
            Thử lại
          </button>

          <Link to="/" className="secondary-button">
            Quay lại trang chủ
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="class-detail-page">
      <ClassroomHeader classData={classData} isTeacher={isTeacher} />

      <nav className="classroom-tabs" aria-label="Nội dung lớp học">
        {tabs.map(({ id, label, icon: Icon }) => (
          <button
            type="button"
            key={id}
            className={`classroom-tab${activeTab === id ? " active" : ""}`}
            aria-pressed={activeTab === id}
            onClick={() => setActiveTab(id)}
          >
            <Icon size={17} strokeWidth={1.7} />

            {label}
          </button>
        ))}
      </nav>

      {actionError && (
        <p className="page-error" role="alert">
          {actionError}
        </p>
      )}

      {detailQuery.isError && (
        <p className="page-error" role="alert">
          Không thể cập nhật lớp học. Đang hiển thị dữ liệu đã lưu.
          <button
            type="button"
            className="secondary-button"
            onClick={() => detailQuery.refetch()}
          >
            Thử lại
          </button>
        </p>
      )}

      <div className="classroom-content">
        {activeTab === "stream" && (
          <Stream
            key={id}
            classData={classData}
            announcements={announcements}
            classroomId={id}
            isTeacher={isTeacher}
            headers={headers}
            announcementsLoading={announcementsQuery.isLoading}
            announcementsError={announcementsQuery.isError}
            onRetryAnnouncements={() => announcementsQuery.refetch()}
            onAnnouncementPosted={refreshAnnouncements}
          />
        )}

        {activeTab === "classwork" && (
          <Classwork
            assignments={classData.assignments ?? EMPTY_LIST}
            isTeacher={isTeacher}
            deletingId={deletingId}
            onCreate={() => setIsCreateModalOpen(true)}
            onEdit={setSelectedAssignment}
            onDelete={handleDeleteAssignment}
          />
        )}

        {activeTab === "people" && (
          <People
            classData={classData}
            currentUserId={userId}
            isTeacher={isTeacher}
            token={token}
          />
        )}
      </div>

      {isTeacher && (
        <CreateAssignmentModal
          isOpen={isCreateModalOpen}
          onClose={() => setIsCreateModalOpen(false)}
          classroomId={id}
          onRefresh={refreshAssignments}
        />
      )}

      {isTeacher && selectedAssignment && (
        <EditAssignmentModal
          isOpen={true}
          onClose={() => setSelectedAssignment(null)}
          assignment={selectedAssignment}
          onRefresh={refreshAssignments}
        />
      )}
    </div>
  );
}

export default function ClassDetail() {
  const { id } = useParams();

  const { user, token } = useContext(AuthContext);

  const authToken = token || localStorage.getItem("token");

  if (!user?.id || !authToken || !id) {
    return (
      <div className="class-detail-page">
        <div className="empty-state">
          <h2>Không thể mở lớp học</h2>

          <p>Vui lòng đăng nhập hoặc kiểm tra đường dẫn lớp học.</p>

          <Link to="/" className="secondary-button">
            Quay lại trang chủ
          </Link>
        </div>
      </div>
    );
  }

  return (
    <ClassDetailContent
      key={`${user.id}:${id}`}
      id={id}
      user={user}
      token={authToken}
    />
  );
}
