import { useContext, useEffect, useMemo, useState } from "react";

import { Link, useSearchParams } from "react-router-dom";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  BookOpen,
  ClipboardList,
  GraduationCap,
  Search,
  Plus,
  Pencil,
  Trash2,
  ExternalLink,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  ArrowRight,
} from "lucide-react";

import { AuthContext } from "../../contexts/AuthContext";

import { useDashboard } from "../../hooks/useDashboard";

import CreateAssignmentModal from "../CreateAssignmentModal/CreateAssignmentModal";

import EditAssignmentModal from "../EditAssignmentModal/EditAssignmentModal";

import { assignmentWorkspaceApi } from "./assignmentWorkspaceApi";

import {
  PAGE_SIZE,
  STATES,
  assignmentState,
  filterAssignments,
  formatDueDate,
} from "./assignmentWorkspaceUtils";

import "./AssignmentWorkspace.scss";

const EMPTY = [];

function State({ title, text, onRetry }) {
  return (
    <div className="aw-empty">
      <ClipboardList size={28} strokeWidth={1.5} aria-hidden="true" />

      <h3>{title}</h3>

      {text && <p>{text}</p>}

      {onRetry && (
        <button type="button" className="aw-button" onClick={onRetry}>
          Thử lại
        </button>
      )}
    </div>
  );
}

function StatusBadge({ item, teacher, now }) {
  const state = assignmentState(item, teacher, now);

  const { label, tone } = STATES[state];

  return <span className={`aw-status ${tone}`}>{label}</span>;
}

function ClassroomAssignments({ classroom, token, userId, teacher, grading }) {
  const queryClient = useQueryClient();

  const classroomId = classroom.id;

  const detailKey = ["classroom-detail", userId, classroomId];

  const [search, setSearch] = useState("");

  const [filter, setFilter] = useState("all");

  const [sort, setSort] = useState("nearest");

  const [page, setPage] = useState(1);

  const [now, setNow] = useState(Date.now);

  const [showCreate, setShowCreate] = useState(false);

  const [editing, setEditing] = useState(null);

  const [message, setMessage] = useState("");

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 60000);

    return () => clearInterval(timer);
  }, []);

  const detail = useQuery({
    queryKey: detailKey,

    queryFn: ({ signal }) =>
      assignmentWorkspaceApi.detail(token, classroomId, signal),

    enabled: Boolean(token && userId && classroomId),

    staleTime: 30000,

    refetchOnMount: "always",

    retry: false,
  });

  const assignments = detail.data?.assignments ?? EMPTY;

  const filtered = useMemo(
    () =>
      filterAssignments(assignments, {
        search,
        filter,
        sort,
        teacher,
        now,
      }),

    [assignments, search, filter, sort, teacher, now],
  );

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));

  const shown = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  useEffect(() => {
    if (page > totalPages) {
      setPage(totalPages);
    }
  }, [page, totalPages]);

  const categories = teacher
    ? ["open", "expired", "no-deadline"]
    : ["todo", "overdue", "submitted", "late", "graded", "unknown"];

  const counts = useMemo(() => {
    const result = {};

    for (const assignment of assignments) {
      const state = assignmentState(assignment, teacher, now);

      result[state] = (result[state] || 0) + 1;
    }

    return result;
  }, [assignments, teacher, now]);

  const refresh = async () => {
    await Promise.all([
      queryClient.invalidateQueries({
        queryKey: detailKey,
        exact: true,
      }),

      queryClient.invalidateQueries({
        queryKey: ["dashboard", userId],
      }),
    ]);
  };

  const removal = useMutation({
    mutationFn: (assignmentId) =>
      assignmentWorkspaceApi.remove(token, assignmentId),

    onSuccess: async () => {
      setMessage("Đã xóa bài tập.");

      await refresh();
    },
  });

  function handleDelete(item) {
    if (!teacher || removal.isPending) {
      return;
    }

    const confirmed = window.confirm(
      `Bạn có chắc muốn xóa bài tập "${item.title}"?\n\nDữ liệu liên quan sẽ được xử lý theo quy định của hệ thống.`,
    );

    if (!confirmed) return;

    setMessage("");

    removal.reset();

    removal.mutate(item.id);
  }

  function changeFilter(value) {
    setFilter(value);

    setPage(1);
  }

  return (
    <>
      {detail.isError ? (
        <State
          title="Không thể tải bài tập"
          text={detail.error?.message}
          onRetry={() => detail.refetch()}
        />
      ) : detail.isPending ? (
        <p className="aw-loading" role="status">
          Đang tải bài tập...
        </p>
      ) : (
        <>
          {!grading && (
            <div className="aw-metrics">
              <button
                type="button"
                className={filter === "all" ? "active" : ""}
                aria-pressed={filter === "all"}
                onClick={() => changeFilter("all")}
              >
                <span>Tất cả bài tập</span>

                <strong>{assignments.length}</strong>
              </button>

              {categories
                .filter((key) => key !== "unknown")
                .map((key) => (
                  <button
                    type="button"
                    key={key}
                    className={filter === key ? "active" : ""}
                    aria-pressed={filter === key}
                    onClick={() => changeFilter(key)}
                  >
                    <span>{STATES[key].label}</span>

                    <strong>{counts[key] || 0}</strong>
                  </button>
                ))}
            </div>
          )}

          <section className="aw-panel">
            <header className="aw-panel-header">
              <div>
                <h2>{grading ? "Bài tập và bài nộp" : "Danh sách bài tập"}</h2>

                <p>
                  {classroom.name} · {assignments.length} bài tập
                </p>
              </div>

              {teacher && !grading && (
                <button
                  type="button"
                  className="aw-button primary"
                  disabled={removal.isPending}
                  onClick={() => setShowCreate(true)}
                >
                  <Plus size={17} />
                  Tạo bài tập
                </button>
              )}

              {grading && (
                <Link
                  className="aw-button"
                  to={`/assignments?classroomId=${classroomId}`}
                >
                  Quản lý bài tập
                  <ArrowRight size={15} />
                </Link>
              )}
            </header>

            <div className="aw-toolbar">
              <label className="aw-search">
                <Search size={18} strokeWidth={1.7} />

                <input
                  type="search"
                  aria-label="Tìm tên bài tập"
                  placeholder="Tìm tên bài tập..."
                  value={search}
                  onChange={(event) => {
                    setSearch(event.target.value);

                    setPage(1);
                  }}
                />
              </label>

              <select
                aria-label="Lọc trạng thái"
                value={filter}
                onChange={(event) => changeFilter(event.target.value)}
              >
                <option value="all">Tất cả trạng thái</option>

                {categories.map((key) => (
                  <option value={key} key={key}>
                    {STATES[key].label}
                  </option>
                ))}
              </select>

              <select
                aria-label="Sắp xếp"
                value={sort}
                onChange={(event) => {
                  setSort(event.target.value);

                  setPage(1);
                }}
              >
                <option value="nearest">Hạn nộp gần nhất</option>

                <option value="latest">Hạn nộp xa nhất</option>

                <option value="title">Theo tên A–Z</option>
              </select>

              <button
                type="button"
                className="aw-button aw-icon"
                title="Làm mới"
                aria-label="Làm mới"
                disabled={detail.isFetching || removal.isPending}
                onClick={() => detail.refetch()}
              >
                <RefreshCw size={17} />
              </button>
            </div>

            {message && (
              <p className="aw-notice" role="status">
                {message}
              </p>
            )}

            {removal.isError && (
              <p className="aw-error" role="alert">
                {removal.error?.message}
              </p>
            )}

            {shown.length === 0 ? (
              <State
                title={
                  assignments.length
                    ? "Không tìm thấy bài tập"
                    : "Chưa có bài tập"
                }
                text={
                  assignments.length
                    ? "Hãy thay đổi từ khóa hoặc bộ lọc."
                    : teacher
                      ? "Tạo bài tập trong lớp để bắt đầu."
                      : "Bài tập mới sẽ xuất hiện tại đây."
                }
              />
            ) : (
              <div className="aw-table-wrap">
                <table className="aw-table">
                  <thead>
                    <tr>
                      <th scope="col">Tên bài tập</th>

                      <th scope="col">Hạn nộp</th>

                      <th scope="col">Trạng thái</th>

                      <th scope="col">Thao tác</th>
                    </tr>
                  </thead>

                  <tbody>
                    {shown.map((item) => (
                      <tr key={item.id}>
                        <td>
                          <Link
                            className="aw-title"
                            to={`/assignment/${item.id}`}
                          >
                            <span className="aw-item-icon">
                              <ClipboardList size={19} strokeWidth={1.7} />
                            </span>

                            <span>{item.title || "Bài tập"}</span>
                          </Link>
                        </td>

                        <td className="aw-date">
                          {formatDueDate(item.dueDate)}
                        </td>

                        <td>
                          <StatusBadge
                            item={item}
                            teacher={teacher}
                            now={now}
                          />
                        </td>

                        <td>
                          <div className="aw-actions">
                            {teacher && (
                              <Link
                                className={`aw-button ${
                                  grading ? "primary" : ""
                                }`}
                                to={`/assignment/${item.id}/submissions`}
                              >
                                <GraduationCap size={16} />

                                {grading ? "Chấm điểm" : "Bài nộp"}
                              </Link>
                            )}

                            {teacher && !grading && (
                              <>
                                <button
                                  type="button"
                                  className="aw-button aw-icon"
                                  title="Sửa bài tập"
                                  aria-label={`Sửa ${item.title}`}
                                  disabled={removal.isPending}
                                  onClick={() => setEditing(item)}
                                >
                                  <Pencil size={16} />
                                </button>

                                <button
                                  type="button"
                                  className="aw-button aw-icon danger"
                                  title="Xóa bài tập"
                                  aria-label={`Xóa ${item.title}`}
                                  disabled={removal.isPending}
                                  onClick={() => handleDelete(item)}
                                >
                                  <Trash2 size={16} />
                                </button>
                              </>
                            )}

                            {!teacher && (
                              <Link
                                className="aw-button"
                                to={`/assignment/${item.id}`}
                              >
                                Mở bài tập
                                <ArrowRight size={15} />
                              </Link>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {filtered.length > 0 && (
              <footer className="aw-pagination">
                <span>{filtered.length} bài tập</span>

                <div>
                  <button
                    type="button"
                    className="aw-button aw-icon"
                    aria-label="Trang trước"
                    disabled={page <= 1}
                    onClick={() => setPage((previous) => previous - 1)}
                  >
                    <ChevronLeft size={18} />
                  </button>

                  <span>
                    Trang {page} / {totalPages}
                  </span>

                  <button
                    type="button"
                    className="aw-button aw-icon"
                    aria-label="Trang sau"
                    disabled={page >= totalPages}
                    onClick={() => setPage((previous) => previous + 1)}
                  >
                    <ChevronRight size={18} />
                  </button>
                </div>
              </footer>
            )}
          </section>
        </>
      )}

      {teacher && !grading && (
        <CreateAssignmentModal
          isOpen={showCreate}
          onClose={() => setShowCreate(false)}
          classroomId={classroomId}
          onRefresh={refresh}
        />
      )}

      {teacher && !grading && editing && (
        <EditAssignmentModal
          isOpen={true}
          assignment={editing}
          onClose={() => setEditing(null)}
          onRefresh={refresh}
        />
      )}
    </>
  );
}

function WorkspaceContent({ user, token, grading }) {
  const { data, isLoading, isError, refetch } = useDashboard();

  const [params, setParams] = useSearchParams();

  const teacher =
    String(user.role ?? user.Role ?? "").toLowerCase() === "teacher";

  const classes = (data?.classrooms ?? EMPTY).filter(
    (item) =>
      item.id &&
      (!teacher || !item.role || String(item.role).toLowerCase() === "teacher"),
  );

  const classroom =
    classes.find((item) => item.id === params.get("classroomId")) || classes[0];

  return (
    <div className="aw-page">
      <header className="aw-heading">
        <h1>{grading ? "Chấm điểm" : "Bài tập"}</h1>

        <p>
          {grading
            ? "Chọn bài tập để xem bài nộp và chấm điểm học sinh."
            : teacher
              ? "Giao và quản lý bài tập theo từng lớp."
              : "Theo dõi hạn nộp và trạng thái bài tập của bạn."}
        </p>
      </header>

      {isError && !data ? (
        <State title="Không thể tải lớp học" onRetry={refetch} />
      ) : isLoading && !data ? (
        <p className="aw-loading" role="status">
          Đang tải lớp học...
        </p>
      ) : !classroom ? (
        <State
          title="Chưa có lớp học"
          text="Bạn cần có lớp học để sử dụng chức năng này."
        />
      ) : (
        <>
          {isError && (
            <p className="aw-error" role="status">
              Chưa cập nhật được danh sách lớp.
              <button
                type="button"
                className="aw-button"
                onClick={() => refetch()}
              >
                Thử lại
              </button>
            </p>
          )}

          <div className="aw-class-filter aw-panel">
            <label htmlFor="aw-class">
              <BookOpen size={18} />
              Lớp học
            </label>

            <select
              id="aw-class"
              value={classroom.id}
              onChange={(event) =>
                setParams(
                  {
                    classroomId: event.target.value,
                  },
                  { replace: true },
                )
              }
            >
              {classes.map((item) => (
                <option value={item.id} key={item.id}>
                  {item.name}
                </option>
              ))}
            </select>

            <Link className="aw-text-link" to={`/class/${classroom.id}`}>
              Vào lớp
              <ExternalLink size={14} />
            </Link>
          </div>

          <ClassroomAssignments
            key={classroom.id}
            classroom={classroom}
            token={token}
            userId={user.id}
            teacher={teacher}
            grading={grading}
          />
        </>
      )}
    </div>
  );
}

export default function AssignmentWorkspace({ mode }) {
  const { user, token } = useContext(AuthContext);

  const grading = mode === "grading";

  const teacher =
    String(user?.role ?? user?.Role ?? "").toLowerCase() === "teacher";

  const authToken = token || localStorage.getItem("token");

  if (!user?.id || !authToken || (grading && !teacher)) {
    return (
      <div className="aw-page">
        <State
          title="Không có quyền truy cập"
          text={
            grading
              ? "Chấm điểm chỉ dành cho giảng viên."
              : "Vui lòng đăng nhập."
          }
        />

        <Link className="aw-button" to="/assignments">
          Xem bài tập
        </Link>
      </div>
    );
  }

  return (
    <WorkspaceContent
      key={`${user.id}:${mode}`}
      user={user}
      token={authToken}
      grading={grading}
    />
  );
}
