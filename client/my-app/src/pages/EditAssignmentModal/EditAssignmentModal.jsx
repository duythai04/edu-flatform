import { useState, useEffect, useRef } from "react";
import {
  X,
  Paperclip,
  FileText,
  Loader2,
  Trash2,
  AlertCircle,
  Undo2,
} from "lucide-react";

import "./EditAssignmentModal.scss";
import { API_BASE_URL } from "../../config/api";
import { safeFetch } from "../../config/fetchHelper";

const MAX_FILE_SIZE = 10 * 1024 * 1024;

const initialData = {
  title: "",
  description: "",
  dueDate: "",
  dueTime: "23:59",
  maxScore: 100,
};

const formatSize = (bytes) => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;

  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

const getLocalDate = (date) => {
  const pad = (value) => String(value).padStart(2, "0");

  return [
    date.getFullYear(),
    pad(date.getMonth() + 1),
    pad(date.getDate()),
  ].join("-");
};

const getLocalTime = (date) => {
  const pad = (value) => String(value).padStart(2, "0");

  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

const EditAssignmentModal = ({ isOpen, onClose, assignment, onRefresh }) => {
  const [asmData, setAsmData] = useState(initialData);
  const [existingFiles, setExistingFiles] = useState([]);
  const [newFiles, setNewFiles] = useState([]);
  const [deletedFileIds, setDeletedFileIds] = useState([]);

  const [loading, setLoading] = useState(false);
  const [loadingDetail, setLoadingDetail] = useState(true);
  const [detailError, setDetailError] = useState("");
  const [error, setError] = useState("");
  const [retryCount, setRetryCount] = useState(0);

  const fileInputRef = useRef(null);
  const savingRef = useRef(false);
  const assignmentId = assignment?.id;

  useEffect(() => {
    if (!isOpen || !assignmentId) return;

    let active = true;

    const fetchDetail = async () => {
      setLoadingDetail(true);
      setDetailError("");
      setError("");
      setNewFiles([]);
      setDeletedFileIds([]);
      setExistingFiles([]);
      setAsmData(initialData);

      const token = localStorage.getItem("token");

      try {
        const { ok, data } = await safeFetch(
          `${API_BASE_URL}/api/assignment/${assignmentId}/detail`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          },
        );

        if (!ok || !data) {
          throw new Error("Không thể tải thông tin bài tập.");
        }

        if (!active) return;

        let due = null;

        if (data.dueDate) {
          const value = data.dueDate;

          due = new Date(
            /(?:Z|[+-]\d{2}:\d{2})$/i.test(value) ? value : `${value}Z`,
          );

          if (Number.isNaN(due.getTime())) {
            due = null;
          }
        }

        setAsmData({
          title: data.title ?? "",
          description: data.description ?? "",
          dueDate: due ? getLocalDate(due) : "",
          dueTime: due ? getLocalTime(due) : "23:59",
          maxScore: data.maxScore ?? 100,
        });

        setExistingFiles(data.files ?? []);
      } catch (err) {
        if (active) {
          setDetailError(err.message);
        }
      } finally {
        if (active) {
          setLoadingDetail(false);
        }
      }
    };

    fetchDetail();

    return () => {
      active = false;
    };
  }, [isOpen, assignmentId, retryCount]);

  const handleInputChange = (event) => {
    const { name, value } = event.target;

    setAsmData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleNewFileChange = (event) => {
    const selected = Array.from(event.target.files ?? []);

    const invalidFiles = selected.filter(
      (file) => file.size === 0 || file.size > MAX_FILE_SIZE,
    );

    const validFiles = selected.filter(
      (file) => file.size > 0 && file.size <= MAX_FILE_SIZE,
    );

    setError(
      invalidFiles.length
        ? "Một số tệp rỗng hoặc vượt quá giới hạn 10 MB."
        : "",
    );

    setNewFiles((prev) => {
      const result = [...prev];

      for (const file of validFiles) {
        const exists = result.some(
          (item) =>
            item.name === file.name &&
            item.size === file.size &&
            item.lastModified === file.lastModified,
        );

        if (!exists) {
          result.push(file);
        }
      }

      return result;
    });

    event.target.value = "";
  };

  const removeNewFile = (index) => {
    setNewFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const toggleDeleteFile = (fileId) => {
    setDeletedFileIds((prev) =>
      prev.includes(fileId)
        ? prev.filter((id) => id !== fileId)
        : [...prev, fileId],
    );
  };

  const buildDueDate = () => {
    if (!asmData.dueDate) return null;

    return new Date(
      `${asmData.dueDate}T${asmData.dueTime || "23:59"}:00`,
    ).toISOString();
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (
      savingRef.current ||
      loadingDetail ||
      detailError ||
      !asmData.title.trim()
    ) {
      return;
    }

    const maxScore = Number(asmData.maxScore);

    if (
      asmData.maxScore === "" ||
      !Number.isInteger(maxScore) ||
      maxScore < 0 ||
      maxScore > 1000
    ) {
      setError("Điểm tối đa phải là số nguyên từ 0 đến 1000.");
      return;
    }

    savingRef.current = true;
    setLoading(true);
    setError("");

    const token = localStorage.getItem("token");

    const headers = {
      Authorization: `Bearer ${token}`,
    };

    const baseUrl = `${API_BASE_URL}/api/assignment/${assignmentId}`;

    let informationSaved = false;

    try {
      const payload = {
        title: asmData.title.trim(),
        description: asmData.description.trim(),
        dueDate: buildDueDate(),
        maxScore,
      };

      const updateResult = await safeFetch(baseUrl, {
        method: "PUT",
        headers: {
          ...headers,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      if (!updateResult.ok) {
        throw new Error("Không thể cập nhật thông tin bài tập.");
      }

      informationSaved = true;

      const failedUploads = [];
      const failedDeletes = [];
      const uploadedFiles = [];

      for (const file of newFiles) {
        const formData = new FormData();

        formData.append("file", file);

        const result = await safeFetch(`${baseUrl}/files`, {
          method: "POST",
          headers,
          body: formData,
        });

        if (!result.ok) {
          failedUploads.push(file);
        } else {
          uploadedFiles.push(file);
        }
      }

      setNewFiles(failedUploads);

      for (const fileId of deletedFileIds) {
        const result = await safeFetch(`${baseUrl}/files/${fileId}`, {
          method: "DELETE",
          headers,
        });

        if (!result.ok) {
          failedDeletes.push(fileId);
        } else {
          setExistingFiles((prev) => prev.filter((file) => file.id !== fileId));
        }
      }

      setDeletedFileIds(failedDeletes);

      if (uploadedFiles.length > 0) {
        const detail = await safeFetch(`${baseUrl}/detail`, {
          headers,
        });

        if (detail.ok && detail.data) {
          setExistingFiles(detail.data.files ?? []);
        }
      }

      await onRefresh?.();

      if (failedUploads.length || failedDeletes.length) {
        const messages = [];

        if (failedUploads.length) {
          messages.push(`${failedUploads.length} tệp chưa tải lên được`);
        }

        if (failedDeletes.length) {
          messages.push(`${failedDeletes.length} tệp chưa xóa được`);
        }

        setError(
          `Thông tin bài tập đã được lưu, nhưng ${messages.join(
            " và ",
          )}. Bạn có thể thử lại.`,
        );

        return;
      }

      onClose();
    } catch (err) {
      setError(
        informationSaved
          ? "Thông tin bài tập đã được lưu, nhưng chưa thể hoàn tất các thay đổi."
          : err.message || "Đã xảy ra lỗi khi lưu bài tập.",
      );
    } finally {
      savingRef.current = false;
      setLoading(false);
    }
  };

  if (!isOpen || !assignmentId) return null;

  return (
    <div className="eam-overlay">
      <form
        className="eam-dialog"
        onSubmit={handleSubmit}
        role="dialog"
        aria-modal="true"
        aria-labelledby="eam-title"
      >
        <header className="eam-header">
          <div>
            <h2 id="eam-title">Chỉnh sửa bài tập</h2>
            <p>Cập nhật nội dung và tài liệu đính kèm.</p>
          </div>

          <button
            type="button"
            className="eam-close"
            onClick={onClose}
            disabled={loading}
            aria-label="Đóng"
          >
            <X size={20} />
          </button>
        </header>

        {loadingDetail ? (
          <div className="eam-loading">
            <Loader2 size={22} className="eam-spin" />
            <span>Đang tải thông tin bài tập...</span>
          </div>
        ) : detailError ? (
          <div className="eam-detail-error">
            <AlertCircle size={24} />
            <p>{detailError}</p>

            <button
              type="button"
              className="eam-button"
              onClick={() => setRetryCount((prev) => prev + 1)}
            >
              Thử lại
            </button>
          </div>
        ) : (
          <>
            {error && (
              <div className="eam-error" role="alert">
                <AlertCircle size={17} />
                <span>{error}</span>
              </div>
            )}

            <div className="eam-body">
              <main className="eam-main">
                <div className="eam-field">
                  <label htmlFor="eam-input-title">
                    Tiêu đề <span>*</span>
                  </label>

                  <input
                    id="eam-input-title"
                    name="title"
                    value={asmData.title}
                    onChange={handleInputChange}
                    placeholder="Nhập tiêu đề bài tập"
                    required
                    disabled={loading}
                  />
                </div>

                <div className="eam-field">
                  <label htmlFor="eam-description">Hướng dẫn</label>

                  <textarea
                    id="eam-description"
                    name="description"
                    value={asmData.description}
                    onChange={handleInputChange}
                    placeholder="Nhập nội dung và yêu cầu bài tập..."
                    disabled={loading}
                  />
                </div>

                <section className="eam-attachments">
                  <div className="eam-section-heading">
                    <h3>Tài liệu đính kèm</h3>

                    <span>
                      {existingFiles.length -
                        deletedFileIds.length +
                        newFiles.length}{" "}
                      tệp
                    </span>
                  </div>

                  {existingFiles.length === 0 && newFiles.length === 0 && (
                    <p className="eam-empty">
                      Bài tập chưa có tài liệu đính kèm.
                    </p>
                  )}

                  <div className="eam-file-list">
                    {existingFiles.map((file) => {
                      const deleted = deletedFileIds.includes(file.id);

                      return (
                        <div
                          key={file.id}
                          className={`eam-file ${
                            deleted ? "eam-file--deleted" : ""
                          }`}
                        >
                          <FileText size={20} className="eam-file-icon" />

                          <div className="eam-file-info">
                            <span title={file.fileName}>{file.fileName}</span>

                            <small>
                              {deleted
                                ? "Sẽ xóa khi lưu"
                                : formatSize(file.fileSize ?? 0)}
                            </small>
                          </div>

                          <button
                            type="button"
                            className="eam-file-action"
                            onClick={() => toggleDeleteFile(file.id)}
                            disabled={loading}
                            title={deleted ? "Hoàn tác" : "Xóa tài liệu"}
                            aria-label={deleted ? "Hoàn tác" : "Xóa tài liệu"}
                          >
                            {deleted ? (
                              <Undo2 size={16} />
                            ) : (
                              <Trash2 size={16} />
                            )}
                          </button>
                        </div>
                      );
                    })}

                    {newFiles.map((file, index) => (
                      <div
                        key={`${file.name}-${file.lastModified}-${index}`}
                        className="eam-file"
                      >
                        <FileText size={20} className="eam-file-icon" />

                        <div className="eam-file-info">
                          <span title={file.name}>{file.name}</span>

                          <small>{formatSize(file.size)} · Chờ tải lên</small>
                        </div>

                        <button
                          type="button"
                          className="eam-file-action"
                          onClick={() => removeNewFile(index)}
                          disabled={loading}
                          aria-label="Bỏ tệp đã chọn"
                        >
                          <X size={16} />
                        </button>
                      </div>
                    ))}
                  </div>

                  <input
                    ref={fileInputRef}
                    type="file"
                    multiple
                    hidden
                    onChange={handleNewFileChange}
                    disabled={loading}
                  />

                  <button
                    type="button"
                    className="eam-button eam-attach-button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={loading}
                  >
                    <Paperclip size={16} />
                    Thêm tài liệu
                  </button>

                  <p className="eam-hint">
                    Dung lượng tối đa 10 MB cho mỗi tệp.
                  </p>
                </section>
              </main>

              <aside className="eam-side">
                <h3>Thiết lập bài tập</h3>

                <div className="eam-field">
                  <label htmlFor="eam-score">Điểm tối đa</label>

                  <input
                    id="eam-score"
                    name="maxScore"
                    type="number"
                    min={0}
                    max={1000}
                    step={1}
                    required
                    value={asmData.maxScore}
                    onChange={handleInputChange}
                    disabled={loading}
                  />
                </div>

                <div className="eam-field">
                  <label htmlFor="eam-date">Ngày hạn nộp</label>

                  <input
                    id="eam-date"
                    name="dueDate"
                    type="date"
                    value={asmData.dueDate}
                    onChange={handleInputChange}
                    disabled={loading}
                  />
                </div>

                {asmData.dueDate && (
                  <div className="eam-field">
                    <label htmlFor="eam-time">Giờ hạn nộp</label>

                    <input
                      id="eam-time"
                      name="dueTime"
                      type="time"
                      value={asmData.dueTime}
                      onChange={handleInputChange}
                      disabled={loading}
                    />
                  </div>
                )}

                <div className="eam-deadline">
                  <span>Hạn nộp bài</span>

                  <strong>
                    {asmData.dueDate
                      ? new Date(
                          `${asmData.dueDate}T${asmData.dueTime || "23:59"}:00`,
                        ).toLocaleString("vi-VN")
                      : "Không giới hạn"}
                  </strong>
                </div>
              </aside>
            </div>
          </>
        )}

        <footer className="eam-footer">
          <span className="eam-footer-note">
            Các trường có dấu * là bắt buộc.
          </span>

          <div className="eam-footer-actions">
            <button
              type="button"
              className="eam-button"
              onClick={onClose}
              disabled={loading}
            >
              Hủy
            </button>

            <button
              type="submit"
              className="eam-button eam-button--primary"
              disabled={
                loading ||
                loadingDetail ||
                !!detailError ||
                !asmData.title.trim()
              }
            >
              {loading && <Loader2 size={16} className="eam-spin" />}

              {loading ? "Đang lưu..." : "Lưu thay đổi"}
            </button>
          </div>
        </footer>
      </form>
    </div>
  );
};

export default EditAssignmentModal;
