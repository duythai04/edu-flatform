import { API_BASE_URL } from "../config/api";

export async function getDashboard(token, signal) {
  const response = await fetch(`${API_BASE_URL}/api/v1/dashboard`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
    },
    signal,
  });

  if (!response.ok) {
    const error = new Error("Không thể tải dữ liệu trang chủ.");

    error.status = response.status;

    throw error;
  }

  return response.json();
}
