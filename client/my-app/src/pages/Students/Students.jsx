import { useContext, useEffect, useRef, useState } from "react";

import { Link, useSearchParams } from "react-router-dom";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  Users,
  Search,
  BookOpen,
  Eye,
  Trash2,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  X,
  Mail,
  ExternalLink,
} from "lucide-react";

import { AuthContext } from "../../contexts/AuthContext";

import { studentsApi } from "./studentsApi";

import "./Students.scss";

const PAGE_SIZE = 20;

const dateFormatter = new Intl.DateTimeFormat("vi-VN", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  timeZone: "Asia/Ho_Chi_Minh",
});

function formatDate(value) {
  const date = value ? new Date(value) : null;

  if (!date || Number.isNaN(date.getTime())) {
    return "—";
  }

  return dateFormatter.format(date);
}

function getInitials(name) {
  return (
    (name || "")
      .trim()
      .split(/\s+/)
      .slice(-2)
      .map((word) => word.charAt(0).toUpperCase())
      .join("") || "?"
  );
}

function retry(count, error) {
  return ![400, 401, 403, 404].includes(error?.status) && count < 1;
}

function ErrorMessage({ error, onRetry }) {
  return (
    <div className="students-error" role="alert">
      <span>{error?.message || "Không thể tải dữ liệu."}</span>

      {onRetry && (
        <button type="button" className="students-button" onClick={onRetry}>
          Thử lại
        </button>
      )}
    </div>
  );
}

function EmptyState({ title, text }) {
  return (
    <div className="students-empty">
      <Users size={30} strokeWidth={1.5} />

      <h3>{title}</h3>

      <p>{text}</p>
    </div>
  );
}

function StudentDetail({ token, userId, classroomId, studentId, onClose }) {
  const panelRef = useRef(null);

  useEffect(() => {
    if (window.matchMedia("(max-width: 1280px)").matches) {
      panelRef.current?.scrollIntoView({
        behavior: "auto",
        block: "start",
      });
    }
  }, []);

  const detail = useQuery({
    queryKey: ["students", userId, "detail", classroomId, studentId],

    queryFn: ({ signal }) =>
      studentsApi.detail(token, classroomId, studentId, signal),

    enabled: Boolean(token && studentId),

    retry,

    staleTime: 0,
  });

  const data = detail.data;

  const attendance = data?.attendance;

  const metrics = [
    {
      label: "Có mặt",
      value: attendance?.present,
      type: "present",
    },
    {
      label: "Đi muộn",
      value: attendance?.late,
      type: "late",
    },
    {
      label: "Vắng mặt",
      value: attendance?.absent,
      type: "absent",
    },
    {
      label: "Có phép",
      value: attendance?.excused,
      type: "excused",
    },
    {
      label: "Chưa đánh dấu",
      value: attendance?.unmarked,
      type: "",
    },
  ];

  return (
    <section
      ref={panelRef}
      className="students-panel students-detail"
      aria-label="Chi tiết học sinh"
    >
      <div className="students-panel-header">
        <h2>Chi tiết học sinh</h2>

        <button
          className="students-icon-button"
          type="button"
          aria-label="Đóng chi tiết"
          onClick={onClose}
        >
          <X size={18} />
        </button>
      </div>

      {detail.isPending && (
        <p className="students-loading" role="status">
          Đang tải thông tin...
        </p>
      )}

      {detail.isError && (
        <ErrorMessage error={detail.error} onRetry={() => detail.refetch()} />
      )}

      {!detail.isError && data && (
        <div className="students-detail-body">
          <div className="student-profile">
            <span className="student-avatar large">
              {getInitials(data.student.fullName)}
            </span>

            <div>
              <h3>{data.student.fullName}</h3>

              <p>Học sinh</p>
            </div>
          </div>

          <dl className="student-info">
            <div>
              <dt>Địa chỉ email</dt>

              <dd>
                <Mail size={15} />

                {data.student.email}
              </dd>
            </div>

            <div>
              <dt>Lớp học</dt>

              <dd>{data.classroomName}</dd>
            </div>

            <div>
              <dt>Ngày tham gia</dt>

              <dd>{formatDate(data.student.joinedAtUtc)}</dd>
            </div>
          </dl>

          <div className="student-attendance-heading">
            <h3>Thống kê chuyên cần</h3>

            <span>
              {attendance?.totalSessions ?? 0} phiên đã đóng có bản ghi
            </span>
          </div>

          <div className="student-attendance-grid">
            {metrics.map(({ label, value, type }) => (
              <div key={label} className={type}>
                <strong>{value ?? 0}</strong>

                <span>{label}</span>
              </div>
            ))}
          </div>

          <Link
            className="students-text-link"
            to={`/attendance?classroomId=${classroomId}`}
          >
            Xem điểm danh của lớp
            <ExternalLink size={14} />
          </Link>
        </div>
      )}
    </section>
  );
}

function StudentList({ token, userId, classroom }) {
  const queryClient = useQueryClient();

  const classroomId = classroom.id;

  const [draft, setDraft] = useState("");

  const [search, setSearch] = useState("");

  const [page, setPage] = useState(1);

  const [selectedStudent, setSelectedStudent] = useState("");

  const [notice, setNotice] = useState("");

  const list = useQuery({
    queryKey: ["students", userId, "list", classroomId, search, page],

    queryFn: ({ signal }) =>
      studentsApi.list(token, classroomId, search, page, PAGE_SIZE, signal),

    enabled: Boolean(token && userId),

    staleTime: 15000,

    retry,
  });

  const students = list.data?.items ?? [];

  const totalCount = list.data?.totalCount ?? 0;

  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));

  useEffect(() => {
    if (list.data && page > totalPages) {
      setPage(totalPages);
    }
  }, [list.data, page, totalPages]);

  const removeStudent = useMutation({
    mutationFn: (studentId) =>
      studentsApi.remove(token, classroomId, studentId),

    onSuccess: async (_, studentId) => {
      if (selectedStudent === studentId) {
        setSelectedStudent("");
      }

      setNotice("Đã xóa học sinh khỏi lớp. Dữ liệu học tập cũ được giữ lại.");

      const detailKey = ["students", userId, "detail", classroomId, studentId];

      await queryClient.cancelQueries({
        queryKey: detailKey,
      });

      queryClient.removeQueries({
        queryKey: detailKey,
      });

      if (students.length === 1 && page > 1) {
        setPage(page - 1);
      }

      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ["students", userId, "list", classroomId],
        }),

        queryClient.invalidateQueries({
          queryKey: ["students", userId, "classrooms"],
        }),

        queryClient.invalidateQueries({
          queryKey: ["dashboard"],
        }),

        queryClient.invalidateQueries({
          queryKey: ["classroom-detail", userId, classroomId],
        }),
      ]);
    },
  });

  const handleRemove = (student) => {
    if (removeStudent.isPending) return;

    const confirmed = window.confirm(
      `Bạn có chắc muốn xóa "${student.fullName}" khỏi lớp "${classroom.name}"?\n\nTài khoản và lịch sử học tập sẽ không bị xóa.`,
    );

    if (!confirmed) return;

    setNotice("");

    removeStudent.reset();

    removeStudent.mutate(student.id);
  };

  const handleSearch = (event) => {
    event.preventDefault();

    setSearch(draft.trim());

    setPage(1);

    setNotice("");
  };

  const clearSearch = () => {
    setDraft("");

    setSearch("");

    setPage(1);

    setNotice("");
  };

  return (
    <div className={`students-layout ${selectedStudent ? "has-detail" : ""}`}>
      <section className="students-panel">
        <div className="students-panel-header">
          <div>
            <h2>Danh sách học sinh</h2>

            <p>
              {classroom.name} · {classroom.studentCount} học sinh
            </p>
          </div>

          <Link className="students-text-link" to={`/class/${classroomId}`}>
            Vào lớp
            <ExternalLink size={14} />
          </Link>
        </div>

        <div className="students-toolbar">
          <form className="students-search" onSubmit={handleSearch}>
            <label className="students-search-box">
              <Search size={18} />

              <input
                type="search"
                placeholder="Tìm theo tên hoặc email..."
                aria-label="Tìm kiếm học sinh"
                value={draft}
                maxLength={150}
                disabled={removeStudent.isPending}
                onChange={(event) => setDraft(event.target.value)}
              />
            </label>

            <button
              type="submit"
              className="students-button primary"
              disabled={removeStudent.isPending}
            >
              Tìm kiếm
            </button>

            {search && (
              <button
                type="button"
                className="students-button"
                onClick={clearSearch}
                disabled={removeStudent.isPending}
              >
                Bỏ lọc
              </button>
            )}
          </form>

          <button
            type="button"
            className="students-icon-button"
            title="Làm mới"
            aria-label="Làm mới danh sách"
            disabled={list.isFetching || removeStudent.isPending}
            onClick={() => list.refetch()}
          >
            <RefreshCw size={17} />
          </button>
        </div>

        {notice && (
          <p className="students-notice" role="status">
            {notice}
          </p>
        )}

        {removeStudent.isError && <ErrorMessage error={removeStudent.error} />}

        {list.isError ? (
          <ErrorMessage error={list.error} onRetry={() => list.refetch()} />
        ) : list.isPending ? (
          <p className="students-loading" role="status">
            Đang tải danh sách học sinh...
          </p>
        ) : students.length === 0 ? (
          <EmptyState
            title={search ? "Không tìm thấy học sinh" : "Lớp chưa có học sinh"}
            text={
              search
                ? "Hãy thử tìm kiếm bằng tên hoặc email khác."
                : "Học sinh có thể tham gia bằng mã lớp."
            }
          />
        ) : (
          <div className="students-table-wrap">
            <table className="students-table">
              <thead>
                <tr>
                  <th scope="col">Học sinh</th>

                  <th scope="col">Email</th>

                  <th scope="col">Ngày tham gia</th>

                  <th scope="col">Thao tác</th>
                </tr>
              </thead>

              <tbody>
                {students.map((student) => (
                  <tr
                    key={student.id}
                    className={student.id === selectedStudent ? "selected" : ""}
                  >
                    <td>
                      <button
                        type="button"
                        className="student-name"
                        disabled={removeStudent.isPending}
                        onClick={() => setSelectedStudent(student.id)}
                      >
                        <span className="student-avatar">
                          {getInitials(student.fullName)}
                        </span>

                        <span>{student.fullName}</span>
                      </button>
                    </td>

                    <td className="student-email">{student.email}</td>

                    <td className="student-date">
                      {formatDate(student.joinedAtUtc)}
                    </td>

                    <td>
                      <div className="students-row-actions">
                        <button
                          type="button"
                          className="students-icon-button"
                          title="Xem chi tiết"
                          aria-label={`Xem chi tiết ${student.fullName}`}
                          disabled={removeStudent.isPending}
                          onClick={() => setSelectedStudent(student.id)}
                        >
                          <Eye size={17} />
                        </button>

                        <button
                          type="button"
                          className="students-icon-button danger"
                          title="Xóa khỏi lớp"
                          aria-label={`Xóa ${student.fullName} khỏi lớp`}
                          disabled={removeStudent.isPending}
                          onClick={() => handleRemove(student)}
                        >
                          <Trash2 size={17} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {!list.isError && !list.isPending && totalCount > 0 && (
          <div className="students-pagination">
            <span>Tổng cộng {totalCount} học sinh</span>

            <div>
              <button
                type="button"
                className="students-icon-button"
                aria-label="Trang trước"
                disabled={page <= 1 || removeStudent.isPending}
                onClick={() => setPage((previous) => previous - 1)}
              >
                <ChevronLeft size={18} />
              </button>

              <span>
                Trang {page} / {totalPages}
              </span>

              <button
                type="button"
                className="students-icon-button"
                aria-label="Trang sau"
                disabled={page >= totalPages || removeStudent.isPending}
                onClick={() => setPage((previous) => previous + 1)}
              >
                <ChevronRight size={18} />
              </button>
            </div>
          </div>
        )}
      </section>

      {selectedStudent && (
        <StudentDetail
          key={selectedStudent}
          token={token}
          userId={userId}
          classroomId={classroomId}
          studentId={selectedStudent}
          onClose={() => setSelectedStudent("")}
        />
      )}
    </div>
  );
}

function TeacherStudents({ token, userId }) {
  const [params, setParams] = useSearchParams();

  const classroomsQuery = useQuery({
    queryKey: ["students", userId, "classrooms"],

    queryFn: ({ signal }) => studentsApi.classrooms(token, signal),

    enabled: Boolean(token && userId),

    staleTime: 15000,

    retry,
  });

  const classrooms = classroomsQuery.data ?? [];

  const classroom =
    classrooms.find((item) => item.id === params.get("classroomId")) ||
    classrooms[0];

  return (
    <div className="students-page">
      <header className="students-heading">
        <div>
          <h1>Quản lý học sinh</h1>

          <p>Quản lý thành viên và theo dõi chuyên cần của từng lớp học.</p>
        </div>
      </header>

      {classroomsQuery.isError ? (
        <ErrorMessage
          error={classroomsQuery.error}
          onRetry={() => classroomsQuery.refetch()}
        />
      ) : classroomsQuery.isPending ? (
        <p className="students-loading" role="status">
          Đang tải lớp học...
        </p>
      ) : !classroom ? (
        <EmptyState
          title="Chưa có lớp học"
          text="Tạo lớp học để bắt đầu quản lý học sinh."
        />
      ) : (
        <>
          <section className="students-panel students-class-filter">
            <label htmlFor="students-classroom">
              <BookOpen size={18} />
              Lớp học
            </label>

            <select
              id="students-classroom"
              value={classroom.id}
              onChange={(event) =>
                setParams({
                  classroomId: event.target.value,
                })
              }
            >
              {classrooms.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          </section>

          <StudentList
            key={classroom.id}
            token={token}
            userId={userId}
            classroom={classroom}
          />
        </>
      )}
    </div>
  );
}

export default function Students() {
  const { user, token } = useContext(AuthContext);

  const isTeacher = String(user?.role ?? "").toLowerCase() === "teacher";

  if (!token || !user?.id || !isTeacher) {
    return (
      <div className="students-page">
        <EmptyState
          title="Không có quyền truy cập"
          text="Chức năng này chỉ dành cho giảng viên."
        />

        <Link className="students-text-link" to="/">
          Về trang chủ
        </Link>
      </div>
    );
  }

  return <TeacherStudents key={user.id} token={token} userId={user.id} />;
}
