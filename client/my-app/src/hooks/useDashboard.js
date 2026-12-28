import { useContext } from "react";
import { useQuery } from "@tanstack/react-query";

import { AuthContext } from "../contexts/AuthContext";
import { getDashboard } from "../services/dashboardService";

export const dashboardKeys = {
  all: ["dashboard"],
  user: (userId) => ["dashboard", userId],
};

export function useDashboard() {
  const { user, token } = useContext(AuthContext);

  return useQuery({
    queryKey: dashboardKeys.user(user?.id),
    queryFn: ({ signal }) => getDashboard(token, signal),
    enabled: Boolean(user?.id && token),
    staleTime: 60 * 1000,
  });
}
