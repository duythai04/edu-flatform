import { useContext, useEffect, useRef, useState } from "react";

import { Link, useLocation, useNavigate } from "react-router-dom";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { QRCodeSVG } from "qrcode.react";

import { CheckCircle2, Clock, Copy, QrCode, RefreshCw, X } from "lucide-react";

import { AuthContext } from "../../contexts/AuthContext";
import { attendanceApi } from "./attendanceApi";

import "./AttendanceQr.scss";

function makeUrl(data) {
  const url = new URL("/attendance/check-in", window.location.origin);

  url.hash = new URLSearchParams({
    sessionId: data.sessionId,
    code: data.code,
  }).toString();

  return url.href;
}

export function AttendanceQrModal({ id, token, closed, onClose }) {
  const dialog = useRef(null);

  const [duration, setDuration] = useState(120);
  const [now, setNow] = useState(Date.now());
  const [copied, setCopied] = useState("");

  const issue = useMutation({
    mutationFn: () => attendanceApi.issueQr(token, id, duration),

    retry: false,

    onSuccess: () => {
      setNow(Date.now());
      setCopied("");
    },
  });

  useEffect(() => {
    const element = dialog.current;

    element.showModal();

    return () => element.close();
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      setNow(Date.now());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const expires = new Date(issue.data?.expiresAtUtc ?? 0).getTime();

  const remaining = Math.max(0, Math.ceil((expires - now) / 1000));

  const valid = Boolean(
    issue.data && remaining > 0 && !closed && !issue.isPending,
  );

  const url = valid ? makeUrl(issue.data) : "";

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url);

      setCopied("Đã sao chép liên kết.");
    } catch {
      setCopied("Không thể sao chép. Hãy quét mã bằng camera.");
    }
  }

  return (
    <dialog
      ref={dialog}
      className="aq-dialog"
      aria-labelledby="aq-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      <div className="aq-header">
        <h2 id="aq-title">
          <QrCode size={22} />
          Điểm danh bằng QR
        </h2>

        <button
          className="aq-close"
          type="button"
          onClick={onClose}
          aria-label="Đóng"
        >
          <X size={21} />
        </button>
      </div>

      <p>Cho sinh viên quét mã bằng camera điện thoại để xác nhận có mặt.</p>

      <label className="aq-duration">
        Thời hạn mã
        <select
          value={duration}
          disabled={closed || issue.isPending}
          onChange={(event) => setDuration(Number(event.target.value))}
        >
          <option value={60}>1 phút</option>
          <option value={120}>2 phút</option>
          <option value={180}>3 phút</option>
          <option value={300}>5 phút</option>
        </select>
      </label>

      <div className="aq-code">
        {valid ? (
          <QRCodeSVG value={url} size={224} level="M" marginSize={4} />
        ) : (
          <div className="aq-placeholder">
            <QrCode size={68} strokeWidth={1} />

            <span>
              {closed
                ? "Phiên đã đóng"
                : issue.isPending
                  ? "Đang tạo mã..."
                  : issue.data
                    ? "Mã đã hết hạn"
                    : "Chưa tạo mã QR"}
            </span>
          </div>
        )}
      </div>

      {valid && (
        <div className="aq-timer">
          <Clock size={18} />
          Còn {Math.floor(remaining / 60)}:
          {String(remaining % 60).padStart(2, "0")}
        </div>
      )}

      {issue.isError && (
        <p className="aq-error" role="alert">
          {issue.error.message}
        </p>
      )}

      <div className="aq-actions">
        <button
          type="button"
          className="aq-primary"
          disabled={closed || issue.isPending}
          onClick={() => issue.mutate()}
        >
          <RefreshCw size={17} />

          {issue.isPending
            ? "Đang tạo..."
            : issue.data
              ? "Tạo mã mới"
              : "Tạo mã QR"}
        </button>

        <button
          type="button"
          className="aq-secondary"
          disabled={!valid}
          onClick={copyLink}
        >
          <Copy size={17} />
          Sao chép liên kết
        </button>
      </div>

      {copied && <p role="status">{copied}</p>}

      <small>
        Mã mới vô hiệu hóa mã cũ. Đóng hộp thoại không hủy mã đang còn hạn.
      </small>
    </dialog>
  );
}

export function AttendanceCheckIn() {
  const { user, token, logout } = useContext(AuthContext);

  const location = useLocation();

  const navigate = useNavigate();

  const queryClient = useQueryClient();

  const params = new URLSearchParams(location.hash.slice(1));

  const sessionId = params.get("sessionId") ?? "";

  const code = params.get("code") ?? "";

  const valid =
    /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(sessionId) &&
    /^[0-9a-f]{64}$/i.test(code);

  const student = String(user?.role ?? "").toLowerCase() === "student";

  const checkIn = useMutation({
    mutationFn: () =>
      attendanceApi.checkIn(token, {
        sessionId,
        code,
      }),

    retry: false,

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["attendance-history", user.id],
      });

      navigate("/attendance/check-in", {
        replace: true,
      });
    },
  });

  const result = checkIn.data;

  return (
    <main className="aq-page">
      <section className="aq-card">
        <span className="aq-brand">ClassNova</span>

        {result ? (
          <>
            <CheckCircle2 size={62} className="aq-success-icon" />

            <h1>
              {result.alreadyCheckedIn
                ? "Đã điểm danh trước đó"
                : "Điểm danh thành công"}
            </h1>

            <p>
              {result.classroomName} · {result.title}
            </p>

            <p>
              Trạng thái:{" "}
              {String(result.status).toLowerCase() === "late" ||
              Number(result.status) === 2
                ? "Đi muộn"
                : "Có mặt"}
            </p>

            {result.markedAtUtc && (
              <p>{new Date(result.markedAtUtc).toLocaleString("vi-VN")}</p>
            )}
          </>
        ) : (
          <>
            <QrCode size={52} />

            <h1>Xác nhận điểm danh</h1>

            <p>{user?.fullName ?? user?.name ?? user?.email}</p>

            {!student ? (
              <>
                <p className="aq-error">
                  Hãy đăng nhập bằng tài khoản sinh viên.
                </p>

                <button type="button" className="aq-secondary" onClick={logout}>
                  Đổi tài khoản
                </button>
              </>
            ) : !valid ? (
              <p className="aq-error">
                Liên kết không hợp lệ. Hãy quét mã QR của giảng viên.
              </p>
            ) : (
              <button
                type="button"
                className="aq-primary"
                disabled={checkIn.isPending}
                onClick={() => checkIn.mutate()}
              >
                {checkIn.isPending ? "Đang xác nhận..." : "Xác nhận có mặt"}
              </button>
            )}

            {checkIn.isError && (
              <p role="alert" className="aq-error">
                {checkIn.error.message}
              </p>
            )}
          </>
        )}

        <Link to="/attendance" className="aq-back">
          Xem lịch sử điểm danh
        </Link>
      </section>
    </main>
  );
}
