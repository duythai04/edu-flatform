import { useContext, useState } from "react";

import {
  Link,
  Navigate,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  ArrowLeft,
  ArrowRight,
  CalendarCheck,
  Check,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Loader2,
  Lock,
  Plus,
  QrCode,
  RefreshCw,
  Users,
} from "lucide-react";

import { AuthContext } from "../../contexts/AuthContext";
import { useDashboard } from "../../hooks/useDashboard";

import { attendanceApi } from "./attendanceApi";
import { AttendanceQrModal } from "./AttendanceQr";

import "./Attendance.scss";

const PAGE_SIZE = 20;

const STATUS = [
  { value: 0, key: "unmarked", label: "Chưa điểm danh" },
  { value: 1, key: "present", label: "Có mặt" },
  { value: 2, key: "late", label: "Đi muộn" },
  { value: 3, key: "absent", label: "Vắng mặt" },
  { value: 4, key: "excused", label: "Nghỉ có phép" },
];

function statusValue(value) {
  if (typeof value === "number") {
    return STATUS[value] ? value : 0;
  }

  return (
    STATUS.find((s) => s.key === String(value).toLowerCase())?.value ??
    ([0, 1, 2, 3, 4].includes(Number(value)) ? Number(value) : 0)
  );
}

function formatDate(value) {
  if (!value) return "—";

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleString("vi-VN", {
        dateStyle: "short",
        timeStyle: "short",
      });
}

function StatusBadge({ value }) {
  const status = STATUS[statusValue(value)];

  return <span className={`att-badge ${status.key}`}>{status.label}</span>;
}

function SessionBadge({ closed }) {
  return (
    <span className={`att-badge ${closed ? "closed" : "present"}`}>
      {closed ? "Đã đóng" : "Đang mở"}
    </span>
  );
}

function PageHeader({
  title,
  description,
  back = "/",
  backLabel = "Quay lại trang chủ",
  action,
}) {
  return (
    <header className="att-header">
      <Link to={back} className="att-back">
        <ArrowLeft size={16} />

        {backLabel}
      </Link>

      <div className="att-heading">
        <div>
          <h1>{title}</h1>

          <p>{description}</p>
        </div>

        {action}
      </div>
    </header>
  );
}

function Empty({ text, loading = false }) {
  return (
    <div className="att-empty">
      {loading ? (
        <Loader2 size={27} className="att-spin" />
      ) : (
        <CalendarCheck size={30} />
      )}

      <p>{text}</p>
    </div>
  );
}

function ErrorMessage({ error }) {
  return error ? (
    <p className="att-error" role="alert">
      {error.message || String(error)}
    </p>
  ) : null;
}

function Pagination({ page, data, onPage, disabled }) {
  if (!data) return null;

  const totalPages = Math.max(1, data.totalPages ?? 1);

  return (
    <footer className="att-pagination">
      <span>
        {data.totalCount ?? 0} kết quả · Trang {page}/{totalPages}
      </span>

      <div>
        <button
          type="button"
          className="att-button secondary icon"
          aria-label="Trang trước"
          disabled={disabled || page <= 1}
          onClick={() => onPage(page - 1)}
        >
          <ChevronLeft size={17} />
        </button>

        <button
          type="button"
          className="att-button secondary icon"
          aria-label="Trang sau"
          disabled={disabled || page >= totalPages}
          onClick={() => onPage(page + 1)}
        >
          <ChevronRight size={17} />
        </button>
      </div>
    </footer>
  );
}

function TeacherAttendance({ userId, token }) {
  const {
    data: dashboard,
    isLoading: classesLoading,
    isError: classesError,
  } = useDashboard();

  const classes = (dashboard?.classrooms ?? []).filter((c) => c.id);

  const [params, setParams] = useSearchParams();

  const selected = params.get("classroomId");

  const classroomId = classes.some((c) => c.id === selected)
    ? selected
    : classes[0]?.id || "";

  const parsedPage = Number(params.get("page"));

  const page =
    selected === classroomId &&
    Number.isSafeInteger(parsedPage) &&
    parsedPage > 0
      ? parsedPage
      : 1;

  const [title, setTitle] = useState("");

  const navigate = useNavigate();

  const queryClient = useQueryClient();

  const sessions = useQuery({
    queryKey: ["attendance-sessions", userId, classroomId, page],

    queryFn: ({ signal }) =>
      attendanceApi.list(token, classroomId, page, PAGE_SIZE, signal),

    enabled: Boolean(token && userId && classroomId),

    staleTime: 30000,
  });

  const create = useMutation({
    mutationFn: (body) => attendanceApi.create(token, body),

    onSuccess: (session, variables) => {
      setTitle("");

      queryClient.invalidateQueries({
        queryKey: ["attendance-sessions", userId, variables.classroomId],
      });

      queryClient.setQueryData(
        ["attendance-detail", userId, session.id],
        session,
      );

      navigate(
        `/attendance/${session.id}?classroomId=${variables.classroomId}`,
      );
    },
  });

  function changeClass(id) {
    create.reset();

    setParams(
      {
        classroomId: id,
        page: "1",
      },
      { replace: true },
    );
  }

  function handleCreate(event) {
    event.preventDefault();

    if (create.isPending || !classroomId || !title.trim()) {
      return;
    }

    create.mutate({
      classroomId,
      title: title.trim(),
    });
  }

  const items = sessions.data?.items ?? [];

  return (
    <>
      <PageHeader
        title="Điểm danh"
        description="Tạo phiên và quản lý chuyên cần theo từng lớp học."
      />

      <section className="att-panel">
        <div className="att-panel-header">
          <h2>
            <Plus size={18} />
            Tạo phiên điểm danh
          </h2>
        </div>

        <form className="att-create" onSubmit={handleCreate}>
          <div className="att-field">
            <label htmlFor="att-classroom">Lớp học</label>

            <select
              id="att-classroom"
              value={classroomId}
              onChange={(event) => changeClass(event.target.value)}
              disabled={classesLoading || !classes.length || create.isPending}
            >
              {classes.length ? (
                classes.map((cls) => (
                  <option key={cls.id} value={cls.id}>
                    {cls.name}
                  </option>
                ))
              ) : (
                <option value="">
                  {classesLoading ? "Đang tải..." : "Chưa có lớp học"}
                </option>
              )}
            </select>
          </div>

          <div className="att-field">
            <label htmlFor="att-title">Tên phiên điểm danh</label>

            <input
              id="att-title"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              maxLength={150}
              required
              disabled={create.isPending}
              placeholder="VD: Điểm danh buổi học số 1"
            />
          </div>

          <button
            type="submit"
            className="att-button primary"
            disabled={!classroomId || !title.trim() || create.isPending}
          >
            {create.isPending ? (
              <Loader2 size={17} className="att-spin" />
            ) : (
              <Plus size={17} />
            )}
            Tạo phiên
          </button>
        </form>

        <ErrorMessage
          error={
            classesError && !dashboard
              ? "Không thể tải danh sách lớp học."
              : null
          }
        />

        <ErrorMessage error={create.error} />
      </section>

      <section className="att-panel">
        <div className="att-panel-header">
          <h2>
            <CalendarCheck size={18} />
            Lịch sử phiên điểm danh
          </h2>

          <button
            type="button"
            className="att-button secondary icon"
            aria-label="Tải lại"
            disabled={!classroomId || sessions.isFetching}
            onClick={() => sessions.refetch()}
          >
            <RefreshCw
              size={16}
              className={sessions.isFetching ? "att-spin" : ""}
            />
          </button>
        </div>

        {classesLoading || (classroomId && sessions.isPending) ? (
          <Empty loading text="Đang tải phiên điểm danh..." />
        ) : !classroomId ? (
          <Empty text="Hãy tạo lớp học trước khi điểm danh." />
        ) : sessions.isError ? (
          <ErrorMessage error={sessions.error} />
        ) : items.length === 0 ? (
          <Empty text="Lớp học này chưa có phiên điểm danh." />
        ) : (
          <div className="att-table-wrap">
            <table className="att-table">
              <thead>
                <tr>
                  <th>Phiên điểm danh</th>
                  <th>Thời gian mở</th>
                  <th>Có mặt / Sĩ số</th>
                  <th>Trạng thái</th>
                  <th></th>
                </tr>
              </thead>

              <tbody>
                {items.map((session) => (
                  <tr key={session.id}>
                    <td>
                      <strong>{session.title}</strong>
                    </td>

                    <td>{formatDate(session.openedAtUtc)}</td>

                    <td>
                      {(session.presentCount ?? 0) + (session.lateCount ?? 0)} /{" "}
                      {session.totalStudents}
                    </td>

                    <td>
                      <SessionBadge
                        closed={
                          session.isClosed ?? Boolean(session.closedAtUtc)
                        }
                      />
                    </td>

                    <td>
                      <Link
                        className="att-link"
                        to={`/attendance/${session.id}?classroomId=${classroomId}`}
                      >
                        Chi tiết
                        <ArrowRight size={15} />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <Pagination
          page={page}
          data={sessions.data}
          disabled={sessions.isFetching}
          onPage={(p) =>
            setParams(
              {
                classroomId,
                page: String(p),
              },
              { replace: true },
            )
          }
        />
      </section>
    </>
  );
}

function AttendanceDetail({ userId, token, id }) {
  const [params] = useSearchParams();

  const [drafts, setDrafts] = useState({});

  const [qrOpen, setQrOpen] = useState(false);

  const queryClient = useQueryClient();

  const queryKey = ["attendance-detail", userId, id];

  const detail = useQuery({
    queryKey,

    queryFn: ({ signal }) => attendanceApi.detail(token, id, signal),

    enabled: Boolean(token && userId && id),

    staleTime: 30000,

    refetchOnWindowFocus: false,

    refetchInterval: qrOpen ? 5000 : false,
  });

  const session = detail.data;

  const classroomId = session?.classroomId ?? params.get("classroomId");

  const back = classroomId
    ? `/attendance?classroomId=${encodeURIComponent(classroomId)}`
    : "/attendance";

  const closed = session?.isClosed ?? Boolean(session?.closedAtUtc);

  const records = session?.records ?? [];

  const save = useMutation({
    mutationFn: (updates) => attendanceApi.update(token, id, updates),

    onMutate: () => queryClient.cancelQueries({ queryKey }),

    onError: (error) => {
      if (error.status === 409 || error.status === 404) {
        queryClient.invalidateQueries({ queryKey });
      }
    },

    onSuccess: (updated) => {
      queryClient.setQueryData(queryKey, updated);

      queryClient.invalidateQueries({
        queryKey: ["attendance-sessions", userId, updated.classroomId],
      });

      setDrafts({});
    },
  });

  const close = useMutation({
    mutationFn: () => attendanceApi.close(token, id),

    onMutate: () => queryClient.cancelQueries({ queryKey }),

    onError: (error) => {
      if (error.status === 409 || error.status === 404) {
        queryClient.invalidateQueries({ queryKey });
      }
    },

    onSuccess: (updated) => {
      queryClient.setQueryData(queryKey, updated);

      queryClient.invalidateQueries({
        queryKey: ["attendance-sessions", userId, updated.classroomId],
      });

      setDrafts({});
    },
  });

  const busy = save.isPending || close.isPending;

  const original = (record) => ({
    status: statusValue(record.status),

    note: record.note ?? "",
  });

  const effective = (record) =>
    closed ? original(record) : (drafts[record.studentId] ?? original(record));

  const pending = records.filter((record) => {
    const before = original(record);

    const after = effective(record);

    return before.status !== after.status || before.note !== after.note;
  });

  function edit(record, patch) {
    setDrafts((previous) => ({
      ...previous,

      [record.studentId]: {
        ...(previous[record.studentId] ?? original(record)),

        ...patch,
      },
    }));
  }

  function markUnmarkedPresent() {
    setDrafts((previous) => {
      const next = { ...previous };

      for (const record of records) {
        const current = previous[record.studentId] ?? original(record);

        if (current.status === 0) {
          next[record.studentId] = {
            ...current,
            status: 1,
          };
        }
      }

      return next;
    });
  }

  function handleSave() {
    if (closed || busy || !pending.length || pending.length > 500) {
      return;
    }

    close.reset();

    save.mutate(
      pending.map((record) => ({
        studentId: record.studentId,

        status: effective(record).status,

        note: effective(record).note.trim() || null,
      })),
    );
  }

  function handleClose() {
    if (closed || busy || pending.length) {
      return;
    }

    const confirmed = window.confirm(
      "Đóng phiên? Học sinh chưa điểm danh sẽ được đánh dấu vắng mặt. Phiên đã đóng không thể chỉnh sửa.",
    );

    if (!confirmed) return;

    save.reset();

    close.mutate();
  }

  if (detail.isPending || detail.isError) {
    return (
      <>
        <PageHeader
          title="Chi tiết điểm danh"
          description="Danh sách kết quả điểm danh."
          back={back}
          backLabel="Quay lại điểm danh"
        />

        <section className="att-panel">
          {detail.isPending ? (
            <Empty loading text="Đang tải dữ liệu..." />
          ) : (
            <ErrorMessage error={detail.error} />
          )}
        </section>
      </>
    );
  }

  const counts = STATUS.map((status) => ({
    ...status,

    count: records.filter((record) => effective(record).status === status.value)
      .length,
  }));

  return (
    <>
      <PageHeader
        title={session.title}
        description={`${session.classroomName} · Mở lúc ${formatDate(session.openedAtUtc)}`}
        back={back}
        backLabel="Quay lại điểm danh"
        action={
          <div className="att-heading-actions">
            <SessionBadge closed={closed} />

            {!closed && (
              <button
                type="button"
                className="att-button primary"
                disabled={busy || pending.length > 0}
                onClick={() => setQrOpen(true)}
              >
                <QrCode size={17} />
                Mã QR
              </button>
            )}

            <button
              type="button"
              className="att-button secondary icon"
              aria-label="Tải lại"
              disabled={busy || pending.length > 0 || detail.isFetching}
              onClick={() => detail.refetch()}
            >
              <RefreshCw
                size={16}
                className={detail.isFetching ? "att-spin" : ""}
              />
            </button>
          </div>
        }
      />

      <div className="att-stats">
        <div className="att-stat total">
          <span>
            <Users size={17} />
            Tổng học sinh
          </span>

          <strong>{records.length}</strong>
        </div>

        {counts.map((status) => (
          <div key={status.value} className={`att-stat ${status.key}`}>
            <span>{status.label}</span>

            <strong>{status.count}</strong>
          </div>
        ))}
      </div>

      <section className="att-panel">
        <div className="att-panel-header">
          <h2>
            <ClipboardCheck size={18} />
            Danh sách học sinh
          </h2>

          {!closed && (
            <button
              type="button"
              className="att-button secondary"
              disabled={
                busy ||
                counts[0].count === 0 ||
                pending.length + counts[0].count > 500
              }
              onClick={markUnmarkedPresent}
            >
              <Check size={16} />
              Có mặt cho các mục chưa điểm danh
            </button>
          )}
        </div>

        <ErrorMessage error={save.error || close.error} />

        {!closed && pending.length > 500 && (
          <ErrorMessage error="Tối đa 500 thay đổi trong một lần lưu." />
        )}

        {closed && (
          <p className="att-closed-note">
            <Lock size={15} />
            Phiên đã đóng lúc {formatDate(session.closedAtUtc)}.
          </p>
        )}

        <div className="att-table-wrap">
          <table className="att-table detail">
            <thead>
              <tr>
                <th>STT</th>
                <th>Học sinh</th>
                <th>Trạng thái</th>
                <th>Thời gian ghi nhận</th>
                <th>Ghi chú</th>
              </tr>
            </thead>

            <tbody>
              {records.map((record, index) => {
                const value = effective(record);

                return (
                  <tr key={record.id}>
                    <td>{index + 1}</td>

                    <td>
                      <strong>{record.studentName}</strong>
                    </td>

                    <td>
                      {closed ? (
                        <StatusBadge value={value.status} />
                      ) : (
                        <select
                          className={`att-status-select ${STATUS[value.status].key}`}
                          aria-label={`Trạng thái của ${record.studentName}`}
                          disabled={busy}
                          value={value.status}
                          onChange={(event) =>
                            edit(record, {
                              status: Number(event.target.value),
                            })
                          }
                        >
                          {STATUS.map((status) => (
                            <option key={status.value} value={status.value}>
                              {status.label}
                            </option>
                          ))}
                        </select>
                      )}
                    </td>

                    <td>{formatDate(record.markedAtUtc)}</td>

                    <td>
                      {closed ? (
                        record.note || "—"
                      ) : (
                        <input
                          className="att-note"
                          aria-label={`Ghi chú cho ${record.studentName}`}
                          value={value.note}
                          maxLength={500}
                          placeholder="Ghi chú..."
                          disabled={busy}
                          onChange={(event) =>
                            edit(record, {
                              note: event.target.value,
                            })
                          }
                        />
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {records.length === 0 && (
            <Empty text="Không có học sinh trong phiên." />
          )}
        </div>

        {!closed && (
          <footer className="att-detail-footer">
            <span>
              {pending.length
                ? `${pending.length} thay đổi chưa lưu`
                : "Đã lưu toàn bộ thay đổi"}
            </span>

            <div>
              <button
                type="button"
                className="att-button secondary"
                disabled={busy || !pending.length}
                onClick={() => {
                  setDrafts({});
                  save.reset();
                }}
              >
                Bỏ thay đổi
              </button>

              <button
                type="button"
                className="att-button primary"
                disabled={busy || !pending.length || pending.length > 500}
                onClick={handleSave}
              >
                {save.isPending ? (
                  <Loader2 size={16} className="att-spin" />
                ) : (
                  <Check size={16} />
                )}
                Lưu điểm danh
              </button>

              <button
                type="button"
                className="att-button danger"
                disabled={busy || pending.length > 0}
                onClick={handleClose}
              >
                {close.isPending ? (
                  <Loader2 size={16} className="att-spin" />
                ) : (
                  <Lock size={16} />
                )}
                Đóng phiên
              </button>
            </div>
          </footer>
        )}
      </section>

      {qrOpen && (
        <AttendanceQrModal
          id={id}
          token={token}
          closed={closed}
          onClose={() => {
            setQrOpen(false);

            detail.refetch();
          }}
        />
      )}
    </>
  );
}

function StudentAttendance({ token, userId }) {
  const [page, setPage] = useState(1);

  const history = useQuery({
    queryKey: ["attendance-history", userId, page],

    queryFn: ({ signal }) =>
      attendanceApi.history(token, page, PAGE_SIZE, signal),

    enabled: Boolean(token && userId),

    staleTime: 15000,
  });

  const items = history.data?.items ?? [];

  return (
    <>
      <PageHeader
        title="Điểm danh của tôi"
        description="Theo dõi lịch sử chuyên cần tại các lớp học."
      />

      <section className="att-panel">
        <div className="att-panel-header">
          <h2>
            <CalendarCheck size={18} />
            Lịch sử điểm danh
          </h2>

          <button
            type="button"
            className="att-button secondary icon"
            aria-label="Tải lại"
            disabled={history.isFetching}
            onClick={() => history.refetch()}
          >
            <RefreshCw
              size={16}
              className={history.isFetching ? "att-spin" : ""}
            />
          </button>
        </div>

        {history.isPending ? (
          <Empty loading text="Đang tải lịch sử điểm danh..." />
        ) : history.isError ? (
          <ErrorMessage error={history.error} />
        ) : !items.length ? (
          <Empty text="Bạn chưa có kết quả điểm danh." />
        ) : (
          <div className="att-table-wrap">
            <table className="att-table">
              <thead>
                <tr>
                  <th>Phiên điểm danh</th>
                  <th>Lớp học</th>
                  <th>Thời gian mở</th>
                  <th>Kết quả</th>
                  <th>Ghi chú</th>
                </tr>
              </thead>

              <tbody>
                {items.map((record) => (
                  <tr key={record.sessionId}>
                    <td>
                      <strong>{record.title}</strong>
                    </td>

                    <td>{record.classroomName}</td>

                    <td>{formatDate(record.openedAtUtc)}</td>

                    <td>
                      <StatusBadge value={record.status} />
                    </td>

                    <td>{record.note || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <Pagination
          page={page}
          data={history.data}
          disabled={history.isFetching}
          onPage={setPage}
        />
      </section>
    </>
  );
}

export default function Attendance() {
  const { user, token } = useContext(AuthContext);

  const { id } = useParams();

  const role = String(user?.role ?? "").toLowerCase();

  const userId = user?.id;

  if (!token || !userId) {
    return <Navigate to="/login" replace />;
  }

  if (id && role !== "teacher") {
    return <Navigate to="/attendance" replace />;
  }

  return (
    <div className="att-page">
      {role === "teacher" ? (
        id ? (
          <AttendanceDetail key={id} id={id} token={token} userId={userId} />
        ) : (
          <TeacherAttendance token={token} userId={userId} />
        )
      ) : role === "student" ? (
        <StudentAttendance token={token} userId={userId} />
      ) : (
        <Empty text="Tài khoản không có quyền truy cập chức năng này." />
      )}
    </div>
  );
}
