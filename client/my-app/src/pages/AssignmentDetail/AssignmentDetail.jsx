import { useState, useEffect, useContext, useRef, useCallback } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import {
  ArrowLeft,
  FileText,
  Paperclip,
  ExternalLink,
  AlertCircle,
  X,
  CheckCircle2,
  Clock,
  Users,
  Upload,
  ArrowRight,
} from "lucide-react";

import { AuthContext } from "../../contexts/AuthContext";
import { API_BASE_URL } from "../../config/api";
import { safeFetch } from "../../config/fetchHelper";

import "./AssignmentDetail.scss";

function formatFileSize(bytes) {
  if (!bytes || bytes < 0) return "0 B";

  const units = ["B", "KB", "MB", "GB"];
  const index = Math.min(
    Math.floor(Math.log(bytes) / Math.log(1024)),
    units.length - 1,
  );

  return `${Number((bytes / 1024 ** index).toFixed(2))} ${units[index]}`;
}

function parseDate(value) {
  if (!value) return null;

  const normalized = /(?:Z|[+-]\d{2}:\d{2})$/i.test(value)
    ? value
    : `${value}Z`;

  const date = new Date(normalized);

  return Number.isNaN(date.getTime()) ? null : date;
}

function formatDate(value, includeTime = false) {
  const date = parseDate(value);

  if (!date) return "Không xác định";

  const options = {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  };

  if (includeTime) {
    options.hour = "2-digit";
    options.minute = "2-digit";
  }

  return date.toLocaleString("vi-VN", options);
}

function getFileUrl(url) {
  if (!url) return "";

  if (/^https?:\/\//i.test(url)) {
    return url;
  }

  return `${API_BASE_URL.replace(/\/$/, "")}/${url.replace(/^\/+/, "")}`;
}

function StatusBadge({ isSubmitted, isLate, isExpired }) {
  if (isSubmitted && isLate) {
    return (
      <span className="assignment-status late">
        <Clock size={13} />
        Nộp muộn
      </span>
    );
  }

  if (isSubmitted) {
    return (
      <span className="assignment-status submitted">
        <CheckCircle2 size={13} />
        Đã nộp
      </span>
    );
  }

  if (isExpired) {
    return (
      <span className="assignment-status expired">
        <AlertCircle size={13} />
        Quá hạn
      </span>
    );
  }

  return <span className="assignment-status assigned">Chưa nộp</span>;
}

function AttachmentItem({ file }) {
  return (
    <a
      href={getFileUrl(file.fileUrl)}
      target="_blank"
      rel="noopener noreferrer"
      className="assignment-attachment"
    >
      <div className="attachment-icon">
        <FileText size={22} strokeWidth={1.6} />
      </div>

      <div className="attachment-information">
        <span className="attachment-name">
          {file.fileName || "Tài liệu đính kèm"}
        </span>

        <span className="attachment-size">{formatFileSize(file.fileSize)}</span>
      </div>

      <ExternalLink size={15} className="attachment-link-icon" />
    </a>
  );
}

function StudentSidebar({ data, assignmentId, token, onRefresh }) {
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [unsubmitting, setUnsubmitting] = useState(false);
  const [error, setError] = useState("");

  const fileRef = useRef(null);

  const submission = data.mySubmission;
  const deadline = parseDate(data.dueDate);
  const submittedAt = parseDate(submission?.submittedAt);

  const isExpired = Boolean(deadline && deadline < new Date());

  const isLate = Boolean(
    data.isSubmitted && submittedAt && deadline && submittedAt > deadline,
  );

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];

    e.target.value = "";

    if (!file) return;

    if (file.size > 20 * 1024 * 1024) {
      setError("Dung lượng tệp không được vượt quá 20 MB.");
      return;
    }

    setSelectedFile(file);
    setError("");
  };

  const removeFile = () => {
    setSelectedFile(null);
    setError("");

    if (fileRef.current) {
      fileRef.current.value = "";
    }
  };

  const handleSubmit = async () => {
    if (!selectedFile || uploading) return;

    if (!token) {
      setError("Phiên đăng nhập đã hết hạn.");
      return;
    }

    setUploading(true);
    setError("");

    try {
      const formData = new FormData();

      formData.append("file", selectedFile);
      formData.append("assignmentId", assignmentId);

      const response = await safeFetch(`${API_BASE_URL}/api/submission`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });

      if (!response.ok) {
        const message =
          typeof response.data === "string"
            ? response.data
            : response.data?.message;

        setError(
          message ||
            (response.status === 0
              ? "Không thể kết nối đến máy chủ."
              : "Nộp bài thất bại. Vui lòng thử lại."),
        );

        return;
      }

      setSelectedFile(null);
      await onRefresh();
    } catch {
      setError("Đã xảy ra lỗi khi nộp bài.");
    } finally {
      setUploading(false);
    }
  };

  const handleUnsubmit = async () => {
    if (!submission?.id || unsubmitting) return;

    if (!window.confirm("Bạn có chắc chắn muốn hủy nộp bài?")) {
      return;
    }

    setUnsubmitting(true);
    setError("");

    try {
      const response = await safeFetch(
        `${API_BASE_URL}/api/submission/${submission.id}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      if (response.ok) {
        await onRefresh();
        return;
      }

      if (response.status === 403) {
        setError("Bạn không có quyền hủy bài nộp này.");
        return;
      }

      if (response.status === 404) {
        setError("Không tìm thấy bài nộp.");
        return;
      }

      setError(
        typeof response.data === "string"
          ? response.data
          : response.data?.message ||
              "Không thể hủy nộp bài. Vui lòng thử lại.",
      );
    } catch {
      setError("Đã xảy ra lỗi khi hủy nộp bài.");
    } finally {
      setUnsubmitting(false);
    }
  };

  return (
    <section className="assignment-panel submission-panel">
      <div className="assignment-panel-header">
        <h2>Bài làm của bạn</h2>

        <StatusBadge
          isSubmitted={data.isSubmitted}
          isLate={isLate}
          isExpired={isExpired}
        />
      </div>

      <div className="assignment-panel-body">
        {error && (
          <div className="assignment-error" role="alert">
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
        )}

        {data.isSubmitted ? (
          <div className="submitted-work">
            <div className="submission-information">
              <span className="section-label">Bài đã nộp</span>

              {submission?.fileUrl && (
                <a
                  href={getFileUrl(submission.fileUrl)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="submitted-file"
                >
                  <FileText size={19} strokeWidth={1.6} />

                  <span>{submission.fileName || "Tệp đã nộp"}</span>

                  <ExternalLink size={14} />
                </a>
              )}

              {!submission?.fileUrl && submission?.content && (
                <p className="submitted-content">{submission.content}</p>
              )}

              {submission?.submittedAt && (
                <p className="submission-time">
                  Thời gian nộp: {formatDate(submission.submittedAt, true)}
                </p>
              )}
            </div>

            <div className="grade-section">
              <span className="section-label">Kết quả chấm điểm</span>

              {submission?.score != null ? (
                <div className="grade-display">
                  <strong>{submission.score}</strong>

                  <span>/ {data.maxScore} điểm</span>
                </div>
              ) : (
                <p className="grade-pending">Chưa được chấm điểm</p>
              )}
            </div>

            <button
              type="button"
              className="assignment-button secondary-button full-width"
              onClick={handleUnsubmit}
              disabled={unsubmitting || !submission?.id}
            >
              {unsubmitting ? "Đang hủy nộp..." : "Hủy nộp bài"}
            </button>
          </div>
        ) : (
          <div className="submission-form">
            <p className="submission-description">
              Đính kèm bài làm của bạn và gửi cho giáo viên.
            </p>

            {isExpired && (
              <div className="deadline-warning">
                <Clock size={15} />

                <span>Bài tập đã quá hạn nộp.</span>
              </div>
            )}

            <input
              ref={fileRef}
              type="file"
              hidden
              disabled={uploading}
              onChange={handleFileChange}
            />

            {selectedFile ? (
              <div className="selected-file">
                <FileText size={21} strokeWidth={1.6} />

                <div className="selected-file-information">
                  <span>{selectedFile.name}</span>

                  <small>{formatFileSize(selectedFile.size)}</small>
                </div>

                <button
                  type="button"
                  className="remove-file-button"
                  aria-label="Xóa tệp đã chọn"
                  disabled={uploading}
                  onClick={removeFile}
                >
                  <X size={16} />
                </button>
              </div>
            ) : (
              <button
                type="button"
                className="file-picker"
                onClick={() => fileRef.current?.click()}
                disabled={uploading}
              >
                <Upload size={21} strokeWidth={1.6} />

                <span>Chọn tệp bài làm</span>

                <small>Tối đa 20 MB</small>
              </button>
            )}

            <button
              type="button"
              className="assignment-button primary-button full-width"
              onClick={handleSubmit}
              disabled={!selectedFile || uploading}
            >
              {uploading ? "Đang nộp bài..." : "Nộp bài"}
            </button>
          </div>
        )}
      </div>
    </section>
  );
}

function TeacherSidebar({ data, assignmentId }) {
  const totalStudents = data.totalStudents || 0;
  const submittedCount = data.submissionCount || 0;

  const missingCount = Math.max(0, totalStudents - submittedCount);

  const percent =
    totalStudents > 0
      ? Math.min(100, Math.round((submittedCount / totalStudents) * 100))
      : 0;

  return (
    <section className="assignment-panel teacher-panel">
      <div className="assignment-panel-header">
        <h2>Tình trạng nộp bài</h2>
      </div>

      <div className="assignment-panel-body">
        <div className="submission-total">
          <Users size={17} strokeWidth={1.7} />

          <span>Tổng số học sinh</span>

          <strong>{totalStudents}</strong>
        </div>

        <div className="submission-statistics">
          <Link
            to={`/assignment/${assignmentId}/submissions`}
            className="statistic-item"
          >
            <strong className="statistic-submitted">{submittedCount}</strong>

            <span>Đã nộp bài</span>
          </Link>

          <div className="statistic-item">
            <strong>{missingCount}</strong>

            <span>Chưa nộp bài</span>
          </div>
        </div>

        <div className="submission-progress">
          <div className="progress-heading">
            <span>Tiến độ nộp bài</span>
            <strong>{percent}%</strong>
          </div>

          <progress value={percent} max={100}>
            {percent}%
          </progress>
        </div>

        <Link
          to={`/assignment/${assignmentId}/submissions`}
          className="assignment-button primary-button full-width"
        >
          Xem danh sách bài nộp
          <ArrowRight size={15} />
        </Link>
      </div>
    </section>
  );
}

function AssignmentInformation({ data }) {
  return (
    <section className="assignment-panel information-panel">
      <div className="assignment-panel-header">
        <h2>Thông tin bài tập</h2>
      </div>

      <div className="assignment-panel-body">
        <dl className="assignment-information-list">
          <div>
            <dt>Lớp học</dt>
            <dd>{data.classroomName || "Lớp học"}</dd>
          </div>

          <div>
            <dt>Giáo viên</dt>
            <dd>{data.teacherName || "Chưa xác định"}</dd>
          </div>

          <div>
            <dt>Ngày giao bài</dt>
            <dd>{formatDate(data.createdAt)}</dd>
          </div>

          <div>
            <dt>Hạn nộp</dt>

            <dd>
              {data.dueDate ? formatDate(data.dueDate, true) : "Không giới hạn"}
            </dd>
          </div>

          <div>
            <dt>Điểm tối đa</dt>
            <dd>{data.maxScore} điểm</dd>
          </div>
        </dl>
      </div>
    </section>
  );
}

export default function AssignmentDetail() {
  const { id } = useParams();
  const navigate = useNavigate();

  const { user, token } = useContext(AuthContext);

  const authToken = token || localStorage.getItem("token");

  const isTeacher = (user?.role || user?.Role)?.toLowerCase() === "teacher";

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const requestRef = useRef(0);

  const fetchDetail = useCallback(async () => {
    const requestId = ++requestRef.current;

    setLoading(true);
    setError("");

    if (!authToken) {
      setData(null);
      setError("Vui lòng đăng nhập để xem bài tập.");
      setLoading(false);
      return;
    }

    try {
      const response = await safeFetch(
        `${API_BASE_URL}/api/assignment/${id}/detail`,
        {
          headers: {
            Authorization: `Bearer ${authToken}`,
          },
        },
      );

      if (requestId !== requestRef.current) return;

      if (!response.ok || !response.data) {
        setData(null);

        if (response.status === 403) {
          setError("Bạn không có quyền xem bài tập này.");
        } else if (response.status === 404) {
          setError("Không tìm thấy bài tập.");
        } else {
          setError("Không thể tải thông tin bài tập.");
        }

        return;
      }

      setData(response.data);
    } catch {
      if (requestId !== requestRef.current) return;

      setData(null);
      setError("Không thể kết nối đến máy chủ.");
    } finally {
      if (requestId === requestRef.current) {
        setLoading(false);
      }
    }
  }, [id, authToken]);

  useEffect(() => {
    fetchDetail();

    return () => {
      requestRef.current += 1;
    };
  }, [fetchDetail]);

  if (loading) {
    return (
      <div className="assignment-detail-page">
        <div className="assignment-page-state" role="status">
          Đang tải thông tin bài tập...
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="assignment-detail-page">
        <div className="assignment-page-state">
          <AlertCircle size={28} strokeWidth={1.5} />

          <h2>Không thể hiển thị bài tập</h2>

          <p>{error || "Bài tập không tồn tại."}</p>

          <div className="state-actions">
            <button
              type="button"
              className="assignment-button secondary-button"
              onClick={() => navigate(-1)}
            >
              Quay lại
            </button>

            <button
              type="button"
              className="assignment-button primary-button"
              onClick={fetchDetail}
            >
              Thử lại
            </button>
          </div>
        </div>
      </div>
    );
  }

  const files = Array.isArray(data.files)
    ? data.files.filter((file) => file.fileUrl)
    : [];

  return (
    <div className="assignment-detail-page">
      <div className="assignment-page-header">
        {data.classroomId ? (
          <Link to={`/class/${data.classroomId}`} className="assignment-back">
            <ArrowLeft size={15} />
            Quay lại lớp học
          </Link>
        ) : (
          <button
            type="button"
            className="assignment-back"
            onClick={() => navigate(-1)}
          >
            <ArrowLeft size={15} />
            Quay lại
          </button>
        )}

        <div className="assignment-breadcrumb">
          <span>{data.classroomName || "Lớp học"}</span>
          <span>/</span>
          <span>Bài tập</span>
        </div>

        <h1>Chi tiết bài tập</h1>

        <p>
          {isTeacher
            ? "Quản lý nội dung và theo dõi tình trạng nộp bài."
            : "Xem yêu cầu bài tập và gửi bài làm cho giáo viên."}
        </p>
      </div>

      <div className="assignment-detail-layout">
        <main className="assignment-main">
          <article className="assignment-panel assignment-content">
            <header className="assignment-heading">
              <div className="assignment-heading-icon">
                <FileText size={27} strokeWidth={1.5} />
              </div>

              <div className="assignment-heading-text">
                <h2>{data.title}</h2>

                <div className="assignment-meta">
                  <span>{data.teacherName}</span>

                  <span className="meta-divider">·</span>

                  <span>Ngày đăng: {formatDate(data.createdAt)}</span>
                </div>
              </div>
            </header>

            <div className="assignment-summary">
              <div>
                <span>Điểm tối đa</span>
                <strong>{data.maxScore} điểm</strong>
              </div>

              <div>
                <span>Hạn nộp bài</span>

                <strong>
                  {data.dueDate
                    ? formatDate(data.dueDate, true)
                    : "Không giới hạn"}
                </strong>
              </div>
            </div>

            <section className="assignment-instructions">
              <h3>Yêu cầu bài tập</h3>

              <p>
                {data.description ||
                  "Giáo viên chưa cung cấp hướng dẫn chi tiết."}
              </p>
            </section>

            <section className="assignment-attachments">
              <div className="attachments-heading">
                <Paperclip size={17} strokeWidth={1.7} />

                <h3>Tài liệu đính kèm</h3>

                <span>{files.length}</span>
              </div>

              {files.length > 0 ? (
                <div className="attachment-list">
                  {files.map((file) => (
                    <AttachmentItem key={file.id} file={file} />
                  ))}
                </div>
              ) : (
                <p className="no-attachments">Không có tài liệu đính kèm.</p>
              )}
            </section>
          </article>
        </main>

        <aside className="assignment-sidebar">
          {isTeacher ? (
            <TeacherSidebar data={data} assignmentId={id} />
          ) : (
            <StudentSidebar
              key={id}
              data={data}
              assignmentId={id}
              token={authToken}
              onRefresh={fetchDetail}
            />
          )}

          <AssignmentInformation data={data} />
        </aside>
      </div>
    </div>
  );
}
