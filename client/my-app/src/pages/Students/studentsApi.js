import { API_BASE_URL } from "../../config/api.js";

export function createStudentsApi(baseUrl, fetchImpl = globalThis.fetch) {
  const root = baseUrl.replace(/\/+$/, "") + "/api/students";

  async function request(token, path, { method = "GET", signal } = {}) {
    if (!token) {
      const error = new Error("Vui lòng đăng nhập.");
      error.status = 401;
      throw error;
    }

    const response = await fetchImpl(root + path, {
      method,

      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
      },

      signal,

      cache: "no-store",
    });

    let data = null;

    const raw = await response.text();

    if (raw) {
      try {
        data = JSON.parse(raw);
      } catch {
        // phản hồi không phải JSON
      }
    }

    if (!response.ok) {
      const messages = {
        401: "Phiên đăng nhập đã hết hạn.",
        403: "Bạn không có quyền quản lý học sinh.",
        404: "Không tìm thấy lớp hoặc học sinh.",
      };

      const error = new Error(
        data?.message ||
          data?.title ||
          messages[response.status] ||
          "Không thể thực hiện yêu cầu.",
      );

      error.status = response.status;

      throw error;
    }

    if (method === "GET" && data === null) {
      throw new Error("Dữ liệu API không hợp lệ.");
    }

    return data;
  }

  const classroomPath = (id) => `/classroom/${encodeURIComponent(id)}`;

  const studentPath = (classroomId, studentId) =>
    `${classroomPath(classroomId)}/${encodeURIComponent(studentId)}`;

  return {
    classrooms(token, signal) {
      return request(token, "/classrooms", { signal });
    },

    list(token, classroomId, search, page, pageSize, signal) {
      const query = new URLSearchParams({
        search: search || "",
        page: String(page),
        pageSize: String(pageSize),
      });

      return request(token, `${classroomPath(classroomId)}?${query}`, {
        signal,
      });
    },

    detail(token, classroomId, studentId, signal) {
      return request(token, studentPath(classroomId, studentId), { signal });
    },

    remove(token, classroomId, studentId) {
      return request(token, studentPath(classroomId, studentId), {
        method: "DELETE",
      });
    },
  };
}

export const studentsApi = createStudentsApi(API_BASE_URL);
