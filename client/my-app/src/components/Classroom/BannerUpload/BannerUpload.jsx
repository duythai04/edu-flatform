import { useRef, useState } from "react";
import { Upload, X, Image, AlertCircle } from "lucide-react";

import ClassroomBanner from "../ClassroomBanner/ClassroomBanner";

import "./BannerUpload.scss";

const MAX_SIZE = 5 * 1024 * 1024;

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];

export default function BannerUpload({
  file,
  previewUrl,
  onChange,
  disabled = false,
}) {
  const inputRef = useRef(null);
  const [error, setError] = useState("");

  const handleSelect = (event) => {
    const selectedFile = event.target.files?.[0];

    event.target.value = "";

    if (!selectedFile) return;

    setError("");

    if (!ALLOWED_TYPES.includes(selectedFile.type)) {
      setError("Chỉ hỗ trợ ảnh JPG, PNG và WebP.");
      return;
    }

    if (selectedFile.size === 0) {
      setError("Tệp ảnh không có nội dung.");
      return;
    }

    if (selectedFile.size > MAX_SIZE) {
      setError("Dung lượng ảnh không được vượt quá 5 MB.");
      return;
    }

    onChange(selectedFile);
  };

  const handleRemove = () => {
    setError("");
    onChange(null);

    if (inputRef.current) {
      inputRef.current.value = "";
    }
  };

  return (
    <div className="banner-upload">
      <div className="bu-preview">
        <ClassroomBanner bannerUrl={previewUrl} height={180} />

        <span className="bu-preview-label">
          {file ? "Ảnh bìa đã chọn" : "Ảnh bìa mặc định"}
        </span>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept=".jpg,.jpeg,.png,.webp"
        onChange={handleSelect}
        disabled={disabled}
        hidden
      />

      {file && (
        <div className="bu-file-info">
          <Image size={18} strokeWidth={1.7} />

          <div className="bu-file-details">
            <strong>{file.name}</strong>

            <span>{(file.size / 1024).toFixed(1)} KB</span>
          </div>
        </div>
      )}

      <div className="bu-actions">
        <button
          type="button"
          className="bu-button"
          disabled={disabled}
          onClick={() => inputRef.current?.click()}
        >
          <Upload size={15} strokeWidth={1.7} />

          {file ? "Thay đổi ảnh" : "Tải ảnh lên"}
        </button>

        {file && (
          <button
            type="button"
            className="bu-button bu-remove"
            onClick={handleRemove}
            disabled={disabled}
          >
            <X size={15} />
            Sử dụng ảnh mặc định
          </button>
        )}
      </div>

      {error && (
        <div className="bu-error" role="alert">
          <AlertCircle size={15} />
          <span>{error}</span>
        </div>
      )}

      <p className="bu-note">
        JPG, PNG hoặc WebP. Tối đa 5 MB. Kích thước khuyến nghị 1600 × 400 px.
      </p>
    </div>
  );
}
