import { useState, useEffect, useContext, useRef } from "react";

import { useParams, useNavigate } from "react-router-dom";

import {
  ArrowLeft,
  FileText,
  ExternalLink,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Clock,
  Users,
  X,
  Search,
  RefreshCw,
} from "lucide-react";

import "./SubmissionList.scss";

import { AuthContext } from "../../contexts/AuthContext";
import { API_BASE_URL } from "../../config/api";
import { safeFetch } from "../../config/fetchHelper";

const normalizeText = (value = "") =>
  String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .trim();

const parseDate = (value) => {
  if (!value || String(value).startsWith("0001-01-01")) {
    return null;
  }

  const text = String(value);

  const date = new Date(
    /(?:Z|[+-]\d{2}:\d{2})$/i.test(text) ? text : `${text}Z`,
  );

  return Number.isNaN(date.getTime()) ? null : date;
};

const formatDate = (value) => {
  const date = parseDate(value);

  if (!date) return "—";

  return date.toLocaleString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const getFileUrl = (value) => {
  if (!value) return null;

  try {
    const url = new URL(value, `${API_BASE_URL.replace(/\/+$/, "")}/`);

    return ["http:", "https:"].includes(url.protocol) ? url.href : null;
  } catch {
    return null;
  }
};

const isLateSubmission = (submittedAt, dueDate) => {
  const submitted = parseDate(submittedAt);
  const deadline = parseDate(dueDate);

  return Boolean(
    submitted && deadline && submitted.getTime() > deadline.getTime(),
  );
};

const getInitials = (name) => {
  const parts = String(name ?? "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (!parts.length) return "?";

  return parts
    .slice(-2)
    .map((part) => part.charAt(0))
    .join("")
    .toUpperCase();
};

const getErrorMessage = (result, fallback) => {
  if (result.status === 0) {
    return "Không thể kết nối đến máy chủ.";
  }

  if (result.status === 401) {
    return "Phiên đăng nhập đã hết hạn.";
  }

  if (result.status === 403) {
    return "Bạn không có quyền thực hiện thao tác này.";
  }

  if (result.status === 404) {
    return "Không tìm thấy dữ liệu yêu cầu.";
  }

  if (typeof result.data === "string" && result.data.trim()) {
    return result.data;
  }

  if (result.data?.errors) {
    const messages = Object.values(result.data.errors).flat();

    if (messages.length) {
      return messages.join(" ");
    }
  }

  return result.data?.message || fallback;
};

const GradeModal = ({
  submission,
  maxScore,
  dueDate,
  token,
  onClose,
  onGraded,
}) => {
  const [score, setScore] = useState(
    submission.score != null ? String(submission.score) : "",
  );

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const savingRef = useRef(false);
  const scoreRef = useRef(null);

  const fileUrl = getFileUrl(submission.fileUrl);

  const isLate = isLateSubmission(submission.submittedAt, dueDate);

  const isGraded = submission.score != null;

  useEffect(() => {
    scoreRef.current?.focus();
  }, []);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === "Escape" && !savingRef.current) {
        onClose();
      }
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose]);

  const handleSave = async (event) => {
    event.preventDefault();

    if (savingRef.current) return;

    const parsedScore = Number(score);

    if (
      !score.trim() ||
      !Number.isFinite(parsedScore) ||
      parsedScore < 0 ||
      parsedScore > maxScore
    ) {
      setError(`Điểm phải nằm trong khoảng từ 0 đến ${maxScore}.`);

      return;
    }

    savingRef.current = true;

    setSaving(true);
    setError("");

    try {
      const result = await safeFetch(
        `${API_BASE_URL}/api/submission/${submission.id}/grade`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            score: parsedScore,
          }),
        },
      );

      if (!result.ok) {
        setError(
          getErrorMessage(result, "Không thể lưu điểm. Vui lòng thử lại."),
        );

        return;
      }

      onGraded({
        id: submission.id,
        score: result.data?.score ?? parsedScore,
      });

      onClose();
    } catch {
      setError("Đã xảy ra lỗi khi lưu điểm.");
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };

  return (
    <div
      className="sl-modal-overlay"
      onClick={() => {
        if (!savingRef.current) onClose();
      }}
    >
      <form
        className="sl-grade-modal"
        onSubmit={handleSave}
        onClick={(event) => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="sl-grade-title"
      >
        <header className="sl-modal-header">
          <div>
            <h2 id="sl-grade-title">
              {isGraded ? "Cập nhật điểm" : "Chấm điểm bài làm"}
            </h2>

            <p>Xem bài làm và đánh giá kết quả học sinh.</p>
          </div>

          <button
            type="button"
            className="sl-icon-button"
            onClick={onClose}
            disabled={saving}
            aria-label="Đóng"
          >
            <X size={20} />
          </button>
        </header>

        <div className="sl-modal-body">
          <div className="sl-student-profile">
            <div className="sl-avatar sl-avatar--large">
              {getInitials(submission.studentName)}
            </div>

            <div className="sl-profile-info">
              <h3>{submission.studentName || "Học sinh"}</h3>

              <p>Nộp lúc: {formatDate(submission.submittedAt)}</p>

              {isLate && (
                <span className="sl-badge sl-badge--late">Nộp muộn</span>
              )}
            </div>
          </div>

          <section className="sl-modal-section">
            <h3>Bài làm của học sinh</h3>

            {fileUrl && (
              <a
                href={fileUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="sl-file-preview"
              >
                <div className="sl-file-preview-icon">
                  <FileText size={24} />
                </div>

                <div className="sl-file-preview-info">
                  <strong>{submission.fileName || "Tệp bài làm"}</strong>

                  <span>Mở tài liệu trong tab mới</span>
                </div>

                <ExternalLink size={16} />
              </a>
            )}

            {submission.content && (
              <div className="sl-content-preview">{submission.content}</div>
            )}

            {!fileUrl && !submission.content && (
              <div className="sl-no-attachment">
                Không có tài liệu đính kèm.
              </div>
            )}
          </section>

          <section className="sl-modal-section">
            <h3>Đánh giá kết quả</h3>

            <label className="sl-input-label" htmlFor="sl-grade-score">
              Điểm số
            </label>

            <div className="sl-grade-input-row">
              <input
                ref={scoreRef}
                id="sl-grade-score"
                type="number"
                min={0}
                max={maxScore}
                step="any"
                value={score}
                onChange={(event) => {
                  setScore(event.target.value);
                  setError("");
                }}
                placeholder="0"
                required
                disabled={saving}
              />

              <span>/ {maxScore} điểm</span>
            </div>

            <p className="sl-input-hint">Nhập điểm từ 0 đến {maxScore}.</p>

            {error && (
              <div className="sl-form-error" role="alert">
                <AlertCircle size={16} />
                <span>{error}</span>
              </div>
            )}
          </section>
        </div>

        <footer className="sl-modal-footer">
          <button
            type="button"
            className="sl-button"
            onClick={onClose}
            disabled={saving}
          >
            Hủy
          </button>

          <button
            type="submit"
            className="sl-button sl-button--primary"
            disabled={saving || !score.trim()}
          >
            {saving && <Loader2 size={15} className="sl-spin" />}

            {saving ? "Đang lưu..." : "Lưu điểm"}
          </button>
        </footer>
      </form>
    </div>
  );
};

const SubmissionList = () => {
  const { id: assignmentId } = useParams();

  const navigate = useNavigate();
  const { token } = useContext(AuthContext);

  const [submissions, setSubmissions] = useState([]);
  const [assignmentInfo, setAssignmentInfo] = useState(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState(null);

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    let active = true;

    const fetchData = async () => {
      setLoading(true);
      setError("");
      setSelected(null);
      setAssignmentInfo(null);
      setSubmissions([]);

      if (!token || !assignmentId) {
        if (active) {
          setError(
            !token
              ? "Bạn cần đăng nhập để xem danh sách bài nộp."
              : "Không tìm thấy mã bài tập.",
          );

          setLoading(false);
        }

        return;
      }

      const headers = {
        Authorization: `Bearer ${token}`,
      };

      try {
        const [assignmentResult, submissionResult] = await Promise.all([
          safeFetch(`${API_BASE_URL}/api/assignment/${assignmentId}/detail`, {
            headers,
          }),

          safeFetch(
            `${API_BASE_URL}/api/submission/assignment/${assignmentId}`,
            { headers },
          ),
        ]);

        if (!active) return;

        if (!assignmentResult.ok || !assignmentResult.data) {
          throw new Error(
            getErrorMessage(
              assignmentResult,
              "Không thể tải thông tin bài tập.",
            ),
          );
        }

        if (!submissionResult.ok || !Array.isArray(submissionResult.data)) {
          throw new Error(
            getErrorMessage(
              submissionResult,
              "Không thể tải danh sách bài nộp.",
            ),
          );
        }

        const score = assignmentResult.data.maxScore;

        if (
          score == null ||
          !Number.isFinite(Number(score)) ||
          Number(score) < 0
        ) {
          throw new Error("Thang điểm của bài tập không hợp lệ.");
        }

        setAssignmentInfo(assignmentResult.data);
        setSubmissions(submissionResult.data);
      } catch (err) {
        if (active) {
          setError(err.message || "Không thể tải dữ liệu.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    fetchData();

    return () => {
      active = false;
    };
  }, [assignmentId, token, retryCount]);

  const handleGraded = (updated) => {
    setSubmissions((prev) =>
      prev.map((submission) =>
        submission.id === updated.id
          ? {
              ...submission,
              score: updated.score,
            }
          : submission,
      ),
    );
  };

  const gradedCount = submissions.filter(
    (submission) => submission.score != null,
  ).length;

  const ungradedCount = submissions.length - gradedCount;

  const maxScore = Number(assignmentInfo?.maxScore ?? 0);

  const filtered = submissions.filter((submission) => {
    const matchSearch = normalizeText(submission.studentName).includes(
      normalizeText(search),
    );

    const matchFilter =
      filter === "all" ||
      (filter === "graded" && submission.score != null) ||
      (filter === "ungraded" && submission.score == null);

    return matchSearch && matchFilter;
  });

  const filters = [
    {
      key: "all",
      label: "Tất cả",
      count: submissions.length,
    },
    {
      key: "ungraded",
      label: "Chờ chấm",
      count: ungradedCount,
    },
    {
      key: "graded",
      label: "Đã chấm",
      count: gradedCount,
    },
  ];

  const handleBack = () => {
    if (assignmentId) {
      navigate(`/assignment/${assignmentId}`);
    } else {
      navigate("/");
    }
  };

  if (loading) {
    return (
      <div className="sl-page">
        <div className="sl-state">
          <Loader2 size={25} className="sl-spin" />
          <p>Đang tải danh sách bài nộp...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="sl-page">
        <div className="sl-state sl-state--error">
          <AlertCircle size={30} />

          <h2>Không thể tải dữ liệu</h2>

          <p>{error}</p>

          <div className="sl-state-actions">
            <button type="button" className="sl-button" onClick={handleBack}>
              Quay lại
            </button>

            <button
              type="button"
              className="sl-button sl-button--primary"
              onClick={() => setRetryCount((prev) => prev + 1)}
            >
              Thử lại
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="sl-page">
      <div className="sl-container">
        <nav className="sl-breadcrumb">
          <button type="button" onClick={handleBack}>
            <ArrowLeft size={15} />
            Chi tiết bài tập
          </button>

          <span>/</span>

          <span>Danh sách bài nộp</span>
        </nav>

        <header className="sl-page-header">
          <div>
            <p className="sl-class-name">
              {assignmentInfo.classroomName || "Lớp học"}
            </p>

            <h1>{assignmentInfo.title}</h1>

            <p className="sl-page-description">
              Quản lý bài nộp và chấm điểm học sinh.
            </p>
          </div>

          <button
            type="button"
            className="sl-button"
            onClick={() => setRetryCount((prev) => prev + 1)}
          >
            <RefreshCw size={15} />
            Làm mới
          </button>
        </header>

        <section className="sl-summary" aria-label="Thống kê bài nộp">
          <div className="sl-summary-item">
            <span>Tổng bài nộp</span>
            <strong>{submissions.length}</strong>
            <small>Bài làm đã nhận</small>
          </div>

          <div className="sl-summary-item">
            <span>Đã chấm điểm</span>
            <strong className="sl-text-success">{gradedCount}</strong>
            <small>Đã có kết quả</small>
          </div>

          <div className="sl-summary-item">
            <span>Chờ chấm điểm</span>
            <strong className="sl-text-warning">{ungradedCount}</strong>
            <small>Cần đánh giá</small>
          </div>

          <div className="sl-summary-item">
            <span>Điểm tối đa</span>
            <strong>{maxScore}</strong>
            <small>Thang điểm bài tập</small>
          </div>
        </section>

        <section className="sl-panel">
          <div className="sl-panel-header">
            <div>
              <h2>Danh sách bài nộp</h2>

              <p>
                Hiển thị {filtered.length} trên {submissions.length} bài nộp.
              </p>
            </div>

            <div className="sl-search">
              <Search size={17} />

              <input
                type="search"
                placeholder="Tìm tên học sinh..."
                aria-label="Tìm tên học sinh"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>
          </div>

          <div className="sl-filters">
            {filters.map((item) => (
              <button
                type="button"
                key={item.key}
                className={`sl-filter ${
                  filter === item.key ? "sl-filter--active" : ""
                }`}
                aria-pressed={filter === item.key}
                onClick={() => setFilter(item.key)}
              >
                {item.label}

                <span>{item.count}</span>
              </button>
            ))}
          </div>

          {filtered.length === 0 ? (
            <div className="sl-empty">
              <Users size={34} />

              <h3>
                {submissions.length === 0
                  ? "Chưa có bài nộp"
                  : "Không tìm thấy kết quả"}
              </h3>

              <p>
                {submissions.length === 0
                  ? "Danh sách sẽ được cập nhật khi học sinh nộp bài."
                  : "Hãy thay đổi từ khóa hoặc bộ lọc tìm kiếm."}
              </p>

              {submissions.length > 0 && (
                <button
                  type="button"
                  className="sl-button"
                  onClick={() => {
                    setSearch("");
                    setFilter("all");
                  }}
                >
                  Xóa bộ lọc
                </button>
              )}
            </div>
          ) : (
            <div className="sl-table-wrap">
              <table className="sl-table">
                <thead>
                  <tr>
                    <th scope="col">STT</th>
                    <th scope="col">Học sinh</th>
                    <th scope="col">Bài làm</th>
                    <th scope="col">Thời gian nộp</th>
                    <th scope="col">Trạng thái</th>
                    <th scope="col">Điểm</th>
                    <th scope="col">Thao tác</th>
                  </tr>
                </thead>

                <tbody>
                  {filtered.map((submission, index) => {
                    const isGraded = submission.score != null;

                    const isLate = isLateSubmission(
                      submission.submittedAt,
                      assignmentInfo.dueDate,
                    );

                    const fileUrl = getFileUrl(submission.fileUrl);

                    return (
                      <tr key={submission.id}>
                        <td className="sl-index">{index + 1}</td>

                        <td>
                          <div className="sl-student-cell">
                            <div className="sl-avatar">
                              {getInitials(submission.studentName)}
                            </div>

                            <span>{submission.studentName || "Học sinh"}</span>
                          </div>
                        </td>

                        <td>
                          {fileUrl ? (
                            <a
                              href={fileUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="sl-file-link"
                            >
                              <FileText size={15} />

                              <span title={submission.fileName}>
                                {submission.fileName || "Xem tài liệu"}
                              </span>

                              <ExternalLink size={12} />
                            </a>
                          ) : submission.content ? (
                            <span className="sl-muted">Văn bản</span>
                          ) : (
                            <span className="sl-muted">—</span>
                          )}
                        </td>

                        <td>
                          <div className="sl-time-cell">
                            <span>{formatDate(submission.submittedAt)}</span>

                            {isLate && (
                              <span className="sl-badge sl-badge--late">
                                <Clock size={11} />
                                Nộp muộn
                              </span>
                            )}
                          </div>
                        </td>

                        <td>
                          {isGraded ? (
                            <span className="sl-badge sl-badge--graded">
                              <CheckCircle2 size={13} />
                              Đã chấm
                            </span>
                          ) : (
                            <span className="sl-badge sl-badge--pending">
                              Chờ chấm
                            </span>
                          )}
                        </td>

                        <td>
                          {isGraded ? (
                            <div className="sl-score">
                              <strong>{submission.score}</strong>

                              <span>/{maxScore}</span>
                            </div>
                          ) : (
                            <span className="sl-muted">—</span>
                          )}
                        </td>

                        <td>
                          <button
                            type="button"
                            className={`sl-button sl-grade-button ${
                              !isGraded ? "sl-button--primary" : ""
                            }`}
                            onClick={() => setSelected(submission)}
                          >
                            {isGraded ? "Sửa điểm" : "Chấm điểm"}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          <footer className="sl-panel-footer">
            <span>Tổng cộng {filtered.length} kết quả</span>

            <span>Thang điểm: {maxScore}</span>
          </footer>
        </section>
      </div>

      {selected && (
        <GradeModal
          key={selected.id}
          submission={selected}
          maxScore={maxScore}
          dueDate={assignmentInfo.dueDate}
          token={token}
          onClose={() => setSelected(null)}
          onGraded={handleGraded}
        />
      )}
    </div>
  );
};

export default SubmissionList;
