import { API_BASE_URL } from "../../config/api";

async function request(
  token,
  path = "",
  { method = "GET", body, signal } = {},
) {
  if (!token) {
    throw new Error("Vui lòng đăng nhập.");
  }

  const response = await fetch(`${API_BASE_URL}/api/calendar${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    signal,
    cache: "no-store",
  });

  const raw = await response.text();

  let data = null;

  try {
    data = raw ? JSON.parse(raw) : null;
  } catch {
    // response không phải json
  }

  if (!response.ok) {
    const error = new Error(
      data?.message ||
        data?.title ||
        (response.status === 401
          ? "Phiên đăng nhập đã hết hạn."
          : response.status === 403
            ? "Bạn không có quyền thực hiện thao tác này."
            : "Không thể thực hiện yêu cầu lịch học."),
    );

    error.status = response.status;

    throw error;
  }

  return data;
}

export const calendarApi = {
  list(token, from, to, signal) {
    const params = new URLSearchParams({ from, to });

    return request(token, `?${params.toString()}`, { signal });
  },

  create(token, body) {
    return request(token, "", {
      method: "POST",
      body,
    });
  },

  update(token, id, body) {
    return request(token, `/${id}`, {
      method: "PUT",
      body,
    });
  },

  remove(token, id) {
    return request(token, `/${id}`, {
      method: "DELETE",
    });
  },
};
