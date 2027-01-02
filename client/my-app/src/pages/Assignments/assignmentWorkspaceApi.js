import { API_BASE_URL } from "../../config/api.js";

export function createAssignmentWorkspaceApi(
  baseUrl,
  fetchImpl = globalThis.fetch,
) {
  const root = baseUrl.replace(/\/+$/, "");

  async function request(path, token, { method = "GET", signal } = {}) {
    if (!token) {
      throw new Error("Vui lòng đăng nhập.");
    }

    const response = await fetchImpl(root + path, {
      method,
      signal,

      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
      },

      cache: "no-store",
    });

    if (!response.ok) {
      const raw = await response.text();

      let message;

      try {
        message = JSON.parse(raw)?.message;
      } catch {
        // phản hồi không phải JSON
      }

      const messages = {
        401: "Phiên đăng nhập đã hết hạn.",
        403: "Bạn không có quyền thực hiện thao tác.",
        404: "Không tìm thấy lớp hoặc bài tập.",
      };

      const error = new Error(
        message || messages[response.status] || "Không thể thực hiện yêu cầu.",
      );

      error.status = response.status;

      throw error;
    }

    if (method === "DELETE") {
      return null;
    }

    const data = await response.json();

    if (data?.id && data.assignments === null) {
      return {
        ...data,
        assignments: [],
      };
    }

    if (!data?.id || !Array.isArray(data.assignments)) {
      throw new Error("API chi tiết lớp chưa trả về danh sách bài tập hợp lệ.");
    }

    return data;
  }

  return {
    detail(token, classroomId, signal) {
      return request(
        `/api/classroom/${encodeURIComponent(classroomId)}`,
        token,
        { signal },
      );
    },

    remove(token, assignmentId) {
      return request(
        `/api/assignment/${encodeURIComponent(assignmentId)}`,
        token,
        { method: "DELETE" },
      );
    },
  };
}

export const assignmentWorkspaceApi =
  createAssignmentWorkspaceApi(API_BASE_URL);
