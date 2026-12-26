import { useState, useEffect } from "react";
import { X, Paperclip, AlertCircle } from "lucide-react";

import { API_BASE_URL } from "../../config/api";
import { safeFetch } from "../../config/fetchHelper";

import "./CreateAssignmentModal.scss";

const initialData = {
  title: "",
  description: "",
  dueDate: "",
  dueTime: "23:59",
  maxScore: 100,
};

export default function CreateAssignmentModal({
  isOpen,
  onClose,
  classroomId,
  onRefresh,
}) {
  if (!isOpen) return null;

  return (
    <AssignmentForm
      classroomId={classroomId}
      onClose={onClose}
      onRefresh={onRefresh}
    />
  );
}

function AssignmentForm({ classroomId, onClose, onRefresh }) {
  const [asmData, setAsmData] = useState(initialData);
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [createdId, setCreatedId] = useState(null);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape" && !loading) {
        onClose();
      }
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [loading, onClose]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;

    setAsmData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleFileChange = (e) => {
    const files = Array.from(e.target.files || []);

    setSelectedFiles((prev) => [...prev, ...files]);

    e.target.value = "";
  };

  const removeFile = (index) => {
    setSelectedFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const buildDueDate = () => {
    if (!asmData.dueDate) return null;

    return new Date(
      `${asmData.dueDate}T${asmData.dueTime || "23:59"}:00`,
    ).toISOString();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (loading || !asmData.title.trim()) return;

    const token = localStorage.getItem("token");

    if (!token) {
      setError("Vui lòng đăng nhập để tạo bài tập.");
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

    setLoading(true);
    setError("");

    try {
      let assignmentId = createdId;

      if (!assignmentId) {
        const response = await safeFetch(`${API_BASE_URL}/api/assignment`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            title: asmData.title.trim(),
            description: asmData.description.trim(),
            dueDate: buildDueDate(),
            maxScore,
            classroomId,
          }),
        });

        if (!response.ok) {
          const message =
            typeof response.data === "string"
              ? response.data
              : response.data?.message;

          throw new Error(message || "Không thể tạo bài tập.");
        }

        assignmentId = response.data?.id;

        if (!assignmentId) {
          await onRefresh?.();

          if (selectedFiles.length > 0) {
            setError(
              "Bài tập đã được tạo nhưng không nhận được ID để tải tài liệu. Vui lòng đóng biểu mẫu và kiểm tra bài tập.",
            );
            setCreatedId("unavailable");
            return;
          }

          onClose();
          return;
        }

        setCreatedId(assignmentId);
      }

      const failedFiles = [];

      for (const file of selectedFiles) {
        const formData = new FormData();
        formData.append("file", file);

        const response = await safeFetch(
          `${API_BASE_URL}/api/assignment/${assignmentId}/files`,
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${token}`,
            },
            body: formData,
          },
        );

        if (!response.ok) {
          failedFiles.push(file);
        }
      }

      setSelectedFiles(failedFiles);

      if (failedFiles.length > 0) {
        setError(
          `Bài tập đã được tạo, nhưng ${failedFiles.length} tài liệu chưa tải lên thành công. Bạn có thể thử lại.`,
        );

        await onRefresh?.();
        return;
      }

      await onRefresh?.();
      onClose();
    } catch (err) {
      setError(err.message || "Đã xảy ra lỗi.");
    } finally {
      setLoading(false);
    }
  };

  const formDisabled = loading || Boolean(createdId);

  return (
    <div className="cam-overlay">
      <form
        className="cam-container"
        role="dialog"
        aria-modal="true"
        aria-labelledby="cam-title"
        onSubmit={handleSubmit}
      >
        <header className="cam-header">
          <div>
            <h2 id="cam-title">Tạo bài tập mới</h2>

            <p>Thiết lập nội dung và yêu cầu của bài tập.</p>
          </div>

          <button
            type="button"
            className="cam-close"
            aria-label="Đóng biểu mẫu"
            onClick={onClose}
            disabled={loading}
          >
            <X size={20} strokeWidth={1.7} />
          </button>
        </header>

        <div className="cam-body">
          <section className="cam-main">
            <h3 className="cam-section-title">Nội dung bài tập</h3>

            <div className="cam-field">
              <label htmlFor="assignment-title">
                Tiêu đề <span className="required">*</span>
              </label>

              <input
                id="assignment-title"
                name="title"
                type="text"
                value={asmData.title}
                onChange={handleInputChange}
                placeholder="Nhập tiêu đề bài tập"
                disabled={formDisabled}
                required
                autoFocus
              />
            </div>

            <div className="cam-field">
              <label htmlFor="assignment-description">Hướng dẫn</label>

              <textarea
                id="assignment-description"
                name="description"
                value={asmData.description}
                onChange={handleInputChange}
                placeholder="Nhập nội dung và yêu cầu của bài tập..."
                disabled={formDisabled}
                rows={7}
              />
            </div>

            <div className="cam-attachments">
              <div className="cam-attachments-header">
                <h3>Tài liệu đính kèm</h3>

                <span>{selectedFiles.length} tệp</span>
              </div>

              {selectedFiles.length === 0 ? (
                <p className="cam-empty-files">Chưa có tài liệu đính kèm.</p>
              ) : (
                <div className="cam-file-list">
                  {selectedFiles.map((file, index) => (
                    <div
                      className="cam-file-item"
                      key={`${file.name}-${index}`}
                    >
                      <Paperclip size={16} strokeWidth={1.7} />

                      <div className="cam-file-info">
                        <span>{file.name}</span>

                        <small>{(file.size / 1024).toFixed(1)} KB</small>
                      </div>

                      <button
                        type="button"
                        className="cam-file-remove"
                        aria-label={`Xóa ${file.name}`}
                        onClick={() => removeFile(index)}
                        disabled={loading}
                      >
                        <X size={15} />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <label className="cam-file-picker">
                <Paperclip size={15} strokeWidth={1.7} />
                Thêm tài liệu
                <input
                  type="file"
                  multiple
                  onChange={handleFileChange}
                  disabled={loading || createdId === "unavailable"}
                />
              </label>
            </div>
          </section>

          <aside className="cam-side">
            <h3 className="cam-section-title">Thiết lập bài tập</h3>

            <div className="cam-field">
              <label htmlFor="assignment-score">Điểm tối đa</label>

              <div className="cam-score-input">
                <input
                  id="assignment-score"
                  name="maxScore"
                  type="number"
                  min={0}
                  max={1000}
                  step={1}
                  value={asmData.maxScore}
                  onChange={handleInputChange}
                  disabled={formDisabled}
                  required
                />

                <span>điểm</span>
              </div>
            </div>

            <div className="cam-field">
              <label htmlFor="assignment-date">Ngày hết hạn</label>

              <input
                id="assignment-date"
                name="dueDate"
                type="date"
                value={asmData.dueDate}
                onChange={handleInputChange}
                disabled={formDisabled}
              />

              <small>Để trống nếu không giới hạn thời gian nộp.</small>
            </div>

            {asmData.dueDate && (
              <div className="cam-field">
                <label htmlFor="assignment-time">Giờ hết hạn</label>

                <input
                  id="assignment-time"
                  name="dueTime"
                  type="time"
                  value={asmData.dueTime}
                  onChange={handleInputChange}
                  disabled={formDisabled}
                />
              </div>
            )}

            <div className="cam-summary">
              <h4>Thông tin bài tập</h4>

              <dl>
                <dt>Điểm tối đa</dt>
                <dd>{asmData.maxScore || 0} điểm</dd>

                <dt>Thời hạn nộp</dt>
                <dd>
                  {asmData.dueDate
                    ? new Date(
                        `${asmData.dueDate}T${asmData.dueTime || "23:59"}:00`,
                      ).toLocaleString("vi-VN")
                    : "Không giới hạn"}
                </dd>

                <dt>Tài liệu đính kèm</dt>
                <dd>{selectedFiles.length} tệp chờ tải lên</dd>
              </dl>
            </div>
          </aside>
        </div>

        {error && (
          <div className="cam-error" role="alert">
            <AlertCircle size={17} />
            <span>{error}</span>
          </div>
        )}

        <footer className="cam-footer">
          <span className="cam-required-note">
            <span>*</span> Trường thông tin bắt buộc
          </span>

          <div className="cam-actions">
            <button
              type="button"
              className="cam-btn-secondary"
              onClick={onClose}
              disabled={loading}
            >
              {createdId ? "Đóng" : "Hủy"}
            </button>

            <button
              type="submit"
              className="cam-btn-primary"
              disabled={
                loading || !asmData.title.trim() || createdId === "unavailable"
              }
            >
              {loading
                ? "Đang xử lý..."
                : createdId
                  ? "Hoàn tất tải tài liệu"
                  : "Giao bài"}
            </button>
          </div>
        </footer>
      </form>
    </div>
  );
}
