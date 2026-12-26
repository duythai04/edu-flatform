import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  Copy,
  Check,
  Info,
  AlertCircle,
  RefreshCw,
} from "lucide-react";

import { API_BASE_URL } from "../../config/api";
import { safeFetch } from "../../config/fetchHelper";

import ClassroomBanner from "../../components/Classroom/ClassroomBanner/ClassroomBanner";
import BannerUpload from "../../components/Classroom/BannerUpload/BannerUpload";

import "./CreateClass.scss";

const colors = [
  { hex: "#243b53", label: "Xanh navy" },
  { hex: "#526d82", label: "Xanh xám" },
  { hex: "#52734d", label: "Xanh lá" },
  { hex: "#94652b", label: "Nâu vàng" },
  { hex: "#8b4545", label: "Đỏ trầm" },
  { hex: "#655477", label: "Tím trầm" },
  { hex: "#6b7280", label: "Xám" },
];

function getErrorMessage(response, fallback) {
  if (response.status === 401) {
    return "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.";
  }

  if (response.status === 403) {
    return "Bạn không có quyền thực hiện thao tác này.";
  }

  if (response.status === 0) {
    return "Không thể kết nối đến máy chủ.";
  }

  if (response.status === 413) {
    return "Dung lượng ảnh vượt quá giới hạn cho phép.";
  }

  if (typeof response.data === "string") {
    return response.data || fallback;
  }

  return response.data?.message || response.data?.title || fallback;
}

export default function CreateClass() {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [selectedColor, setSelectedColor] = useState(colors[0]);

  const [bannerFile, setBannerFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);

  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [createdClass, setCreatedClass] = useState(null);
  const [bannerPending, setBannerPending] = useState(false);

  const [error, setError] = useState("");
  const [copyMessage, setCopyMessage] = useState("");

  const busyRef = useRef(false);
  const createdRef = useRef(null);
  const previewRef = useRef(null);

  const classCode = createdClass?.classCode;

  const busy = loading || uploading;
  const formDisabled = busy || Boolean(createdClass);

  useEffect(() => {
    return () => {
      if (previewRef.current) {
        URL.revokeObjectURL(previewRef.current);
      }
    };
  }, []);

  const handleBannerChange = (file) => {
    if (previewRef.current) {
      URL.revokeObjectURL(previewRef.current);
      previewRef.current = null;
    }

    setBannerFile(file);

    if (file) {
      const url = URL.createObjectURL(file);

      previewRef.current = url;
      setPreviewUrl(url);
    } else {
      setPreviewUrl(null);
    }
  };

  const uploadBanner = async (classId, file, token) => {
    setUploading(true);

    try {
      const formData = new FormData();

      formData.append("file", file);

      const response = await safeFetch(
        `${API_BASE_URL}/api/classroom/${classId}/banner`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
          },
          body: formData,
        },
      );

      if (!response.ok) {
        setBannerPending(true);

        setError(
          "Lớp học đã được tạo, nhưng chưa tải được ảnh bìa. " +
            getErrorMessage(response, "Vui lòng thử lại."),
        );

        return false;
      }

      if (!response.data?.bannerUrl) {
        setBannerPending(true);
        setError("Máy chủ chưa trả về đường dẫn ảnh bìa.");
        return false;
      }

      setCreatedClass((current) => ({
        ...current,
        bannerUrl: response.data.bannerUrl,
      }));

      setBannerPending(false);
      setError("");

      handleBannerChange(null);

      return true;
    } catch (err) {
      console.error("upload banner:", err);

      setBannerPending(true);
      setError("Lớp học đã được tạo nhưng tải ảnh bìa thất bại.");

      return false;
    } finally {
      setUploading(false);
    }
  };

  const handleCreateClassroom = async (event) => {
    event.preventDefault();

    if (busyRef.current || createdRef.current) return;

    if (!name.trim()) {
      setError("Vui lòng nhập tên lớp học.");
      return;
    }

    const token = localStorage.getItem("token");

    if (!token) {
      setError("Vui lòng đăng nhập để tạo lớp học.");
      return;
    }

    busyRef.current = true;
    setLoading(true);
    setError("");

    try {
      const response = await safeFetch(`${API_BASE_URL}/api/classroom`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: name.trim(),
          description: description.trim(),
          color: selectedColor.hex,
        }),
      });

      if (!response.ok) {
        setError(
          getErrorMessage(response, "Không thể tạo lớp học. Vui lòng thử lại."),
        );

        return;
      }

      const classroom = {
        id: response.data?.id,
        classCode: response.data?.classCode,
        bannerUrl: response.data?.bannerUrl || null,
      };

      createdRef.current = classroom;
      setCreatedClass(classroom);
      setLoading(false);

      if (!classroom.id) {
        setError(
          "Lớp học đã được tạo nhưng chưa nhận được ID. " +
            "Vui lòng kiểm tra danh sách lớp học.",
        );

        return;
      }

      if (bannerFile) {
        setBannerPending(true);

        await uploadBanner(classroom.id, bannerFile, token);
      }
    } catch (err) {
      console.error("create classroom:", err);
      setError("Đã xảy ra lỗi khi tạo lớp học.");
    } finally {
      busyRef.current = false;
      setLoading(false);
    }
  };

  const handleRetryBanner = async () => {
    if (busyRef.current || !createdClass?.id || !bannerFile) {
      return;
    }

    const token = localStorage.getItem("token");

    if (!token) {
      setError("Vui lòng đăng nhập lại.");
      return;
    }

    busyRef.current = true;
    setError("");

    try {
      await uploadBanner(createdClass.id, bannerFile, token);
    } finally {
      busyRef.current = false;
    }
  };

  const handleSkipBanner = () => {
    if (busyRef.current) return;

    handleBannerChange(null);
    setBannerPending(false);
    setError("");
  };

  const handleCopyCode = async () => {
    if (!classCode) return;

    try {
      await navigator.clipboard.writeText(classCode);
      setCopyMessage("Đã sao chép mã lớp.");
    } catch {
      setCopyMessage("Không thể sao chép tự động. Vui lòng sao chép thủ công.");
    }
  };

  const displayedBanner = previewUrl || createdClass?.bannerUrl;

  return (
    <div className="cc-root">
      <header className="cc-header">
        <Link to="/" className="cc-back-link">
          <ArrowLeft size={16} strokeWidth={1.7} />
          Quay lại trang chủ
        </Link>

        <h1>Tạo lớp học mới</h1>

        <p>Khởi tạo lớp học và cung cấp mã tham gia cho học sinh.</p>
      </header>

      <div className="cc-layout">
        <section className="cc-panel">
          <div className="cc-panel-header">
            <h2>Thông tin lớp học</h2>
          </div>

          <form className="cc-form" onSubmit={handleCreateClassroom}>
            <div className="cc-field">
              <label htmlFor="class-name">
                Tên lớp học <span className="cc-required">*</span>
              </label>

              <input
                id="class-name"
                type="text"
                placeholder="Ví dụ: Lập trình hướng đối tượng"
                value={name}
                onChange={(event) => setName(event.target.value)}
                disabled={formDisabled}
                required
              />

              <small>Tên lớp học sẽ được hiển thị cho tất cả thành viên.</small>
            </div>

            <div className="cc-field">
              <label htmlFor="class-description">Mô tả lớp học</label>

              <textarea
                id="class-description"
                placeholder="Nhập nội dung, mục tiêu hoặc thông tin về lớp học..."
                rows={6}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                disabled={formDisabled}
              />
            </div>

            <fieldset className="cc-banner-field">
              <legend>
                Ảnh bìa lớp học
                <span className="cc-optional">Không bắt buộc</span>
              </legend>

              <p className="cc-banner-description">
                Tải lên ảnh riêng cho lớp học hoặc sử dụng ảnh mặc định của hệ
                thống.
              </p>

              {createdClass && !bannerPending ? (
                <ClassroomBanner
                  bannerUrl={createdClass.bannerUrl}
                  height={180}
                />
              ) : (
                <BannerUpload
                  file={bannerFile}
                  previewUrl={previewUrl}
                  onChange={handleBannerChange}
                  disabled={busy}
                />
              )}
            </fieldset>

            <fieldset className="cc-color-field">
              <legend>Màu nhận diện</legend>

              <div className="cc-colors">
                {colors.map((color) => (
                  <button
                    key={color.hex}
                    type="button"
                    className={`cc-color${
                      selectedColor.hex === color.hex ? " active" : ""
                    }`}
                    style={{
                      backgroundColor: color.hex,
                    }}
                    title={color.label}
                    aria-label={color.label}
                    aria-pressed={selectedColor.hex === color.hex}
                    onClick={() => setSelectedColor(color)}
                    disabled={formDisabled}
                  >
                    {selectedColor.hex === color.hex && (
                      <Check size={15} strokeWidth={2} />
                    )}
                  </button>
                ))}
              </div>

              <small>Màu đã chọn: {selectedColor.label}</small>
            </fieldset>

            {error && (
              <div className="cc-status error" role="alert">
                <AlertCircle size={17} />
                <span>{error}</span>
              </div>
            )}

            {uploading && (
              <div className="cc-status processing" role="status">
                <RefreshCw size={17} className="cc-spinner" />

                <span>Đang tải ảnh bìa lên...</span>
              </div>
            )}

            {createdClass && !bannerPending && !busy && (
              <div className="cc-status success" role="status">
                <Check size={17} />

                <span>
                  Lớp học đã được tạo thành công.
                  {createdClass.bannerUrl
                    ? " Ảnh bìa đã được cập nhật."
                    : " Đang sử dụng ảnh bìa mặc định."}
                </span>
              </div>
            )}

            {createdClass && bannerPending && !busy && (
              <div className="cc-banner-retry">
                <button
                  type="button"
                  className="cc-btn-primary"
                  onClick={handleRetryBanner}
                  disabled={!bannerFile}
                >
                  <RefreshCw size={15} />
                  Thử lại tải ảnh
                </button>

                <button
                  type="button"
                  className="cc-btn-secondary"
                  onClick={handleSkipBanner}
                >
                  Dùng ảnh mặc định
                </button>
              </div>
            )}

            <div className="cc-form-footer">
              <span className="cc-required-note">
                <span>*</span> Thông tin bắt buộc
              </span>

              <div className="cc-actions">
                {createdClass ? (
                  !busy &&
                  !bannerPending && (
                    <Link
                      to={createdClass.id ? `/class/${createdClass.id}` : "/"}
                      className="cc-btn-primary"
                    >
                      {createdClass.id ? "Vào lớp học" : "Về trang chủ"}
                    </Link>
                  )
                ) : (
                  <>
                    <Link to="/" className="cc-btn-secondary">
                      Hủy
                    </Link>

                    <button
                      type="submit"
                      className="cc-btn-primary"
                      disabled={busy || !name.trim()}
                    >
                      {loading ? "Đang tạo lớp..." : "Tạo lớp học"}
                    </button>
                  </>
                )}
              </div>
            </div>
          </form>
        </section>

        <aside className="cc-side">
          <section className="cc-panel">
            <div className="cc-panel-header">
              <h2>Mã lớp học</h2>
            </div>

            <div className="cc-code-content">
              <p>
                Mã lớp được hệ thống cấp tự động sau khi tạo lớp thành công.
              </p>

              <div className="cc-code-box">
                <span className="cc-code-label">Mã tham gia</span>

                <strong className={`cc-code${classCode ? "" : " empty"}`}>
                  {classCode || "-------"}
                </strong>
              </div>

              <button
                type="button"
                className="cc-btn-secondary cc-copy-button"
                onClick={handleCopyCode}
                disabled={!classCode}
              >
                <Copy size={15} strokeWidth={1.7} />
                Sao chép mã lớp
              </button>

              {copyMessage && (
                <p className="cc-copy-message" role="status">
                  {copyMessage}
                </p>
              )}

              <p className="cc-code-note">
                Cung cấp mã này cho học sinh để tham gia lớp học.
              </p>
            </div>
          </section>

          <section className="cc-panel">
            <div className="cc-panel-header">
              <h2>Xem trước</h2>
            </div>

            <div className="cc-preview-content">
              <div
                className="cc-preview-card"
                style={{
                  borderTopColor: selectedColor.hex,
                }}
              >
                <ClassroomBanner bannerUrl={displayedBanner} height={100} />

                <h3>{name.trim() || "Tên lớp học"}</h3>

                <p>
                  {description.trim() || "Mô tả lớp học sẽ xuất hiện tại đây."}
                </p>

                <div className="cc-preview-footer">
                  Mã lớp: {classCode || "Chưa được cấp"}
                </div>
              </div>
            </div>
          </section>

          <section className="cc-panel">
            <div className="cc-panel-header">
              <h2>
                <Info size={16} strokeWidth={1.7} />
                Hướng dẫn
              </h2>
            </div>

            <div className="cc-help-content">
              <ol>
                <li>Nhập tên và mô tả lớp học.</li>

                <li>Tải ảnh bìa riêng nếu cần.</li>

                <li>Chọn màu nhận diện phù hợp.</li>

                <li>Xác nhận tạo lớp học.</li>

                <li>Gửi mã tham gia cho học sinh.</li>
              </ol>

              <div className="cc-help-note">
                <strong>Lưu ý</strong>

                <p>Chỉ chia sẻ mã lớp với những học sinh được phép tham gia.</p>
              </div>
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}
