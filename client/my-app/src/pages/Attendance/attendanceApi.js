import { API_BASE_URL } from "../../config/api";
import { safeFetch } from "../../config/fetchHelper";

async function request(token, path, { method = "GET", body, signal } = {}) {
  if (!token) {
    throw new Error("Vui lòng đăng nhập.");
  }

  const response = await safeFetch(`${API_BASE_URL}/api/attendance${path}`, {
    method,

    headers: {
      Authorization: `Bearer ${token}`,

      ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
    },

    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),

    ...(signal ? { signal } : {}),
  });

  if (!response.ok) {
    const data = response.data;

    const message =
      (typeof data === "string" ? data : data?.message || data?.title) ||
      "Không thể thực hiện yêu cầu điểm danh.";

    const error = new Error(message);

    error.status = response.status;

    throw error;
  }

  return response.data;
}

const pageQuery = (page, pageSize) => `?page=${page}&pageSize=${pageSize}`;

export const attendanceApi = {
  list(token, classroomId, page, pageSize, signal) {
    return request(
      token,
      `/classroom/${classroomId}${pageQuery(page, pageSize)}`,
      { signal },
    );
  },

  create(token, body) {
    return request(token, "/sessions", {
      method: "POST",
      body,
    });
  },

  detail(token, id, signal) {
    return request(token, `/sessions/${id}`, {
      signal,
    });
  },

  update(token, id, records) {
    return request(token, `/sessions/${id}/records`, {
      method: "PUT",
      body: { records },
    });
  },

  close(token, id) {
    return request(token, `/sessions/${id}/close`, {
      method: "POST",
    });
  },

  history(token, page, pageSize, signal) {
    return request(token, `/my${pageQuery(page, pageSize)}`, { signal });
  },

  issueQr(token, id, expiresInSeconds) {
    return request(token, `/sessions/${id}/qr`, {
      method: "POST",
      body: { expiresInSeconds },
    });
  },

  checkIn(token, body) {
    return request(token, "/check-in", {
      method: "POST",
      body,
    });
  },
};
