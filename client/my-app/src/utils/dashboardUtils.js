export function parseDashboardDate(value) {
  if (!value) return null;

  const normalized = /(?:Z|[+-]\d{2}:\d{2})$/i.test(value)
    ? value
    : `${value}Z`;

  const date = new Date(normalized);

  return Number.isNaN(date.getTime()) ? null : date;
}

export function getDashboardActivities(dashboard) {
  if (!dashboard) return [];

  const announcements = (dashboard.announcements ?? []).map((item) => ({
    ...item,
    type: "announcement",
    classId: item.classroomId,
    className: item.classroomName,
    preview: item.content,
  }));

  const assignments = (dashboard.upcomingAssignments ?? []).map((item) => ({
    ...item,
    type: "assignment",
    classId: item.classroomId,
    className: item.classroomName,
    preview: item.description,
  }));

  return [...announcements, ...assignments].sort(
    (a, b) =>
      (parseDashboardDate(b.createdAt)?.getTime() ?? 0) -
      (parseDashboardDate(a.createdAt)?.getTime() ?? 0),
  );
}

export function getDashboardDeadlines(dashboard, limit = 5) {
  return (dashboard?.upcomingAssignments ?? [])
    .filter(
      (item) => (parseDashboardDate(item.dueDate)?.getTime() ?? 0) > Date.now(),
    )
    .map((item) => ({
      ...item,
      classId: item.classroomId,
      className: item.classroomName,
    }))
    .sort(
      (a, b) => parseDashboardDate(a.dueDate) - parseDashboardDate(b.dueDate),
    )
    .slice(0, limit);
}

export function getNotificationStorageKey(userId) {
  return `lastReadNotifications:${userId}`;
}

export function getLastReadTime(userId) {
  if (!userId) return 0;

  const value = localStorage.getItem(getNotificationStorageKey(userId));

  return parseDashboardDate(value)?.getTime() ?? 0;
}

export function getUnreadCount(activities, lastReadTime) {
  return activities.filter(
    (item) =>
      (parseDashboardDate(item.createdAt)?.getTime() ?? 0) > lastReadTime,
  ).length;
}

export function markNotificationsRead(userId, readAt) {
  if (!userId || !Number.isFinite(readAt)) return;

  const nextReadTime = Math.max(getLastReadTime(userId), readAt);

  localStorage.setItem(
    getNotificationStorageKey(userId),
    new Date(nextReadTime).toISOString(),
  );

  window.dispatchEvent(
    new CustomEvent("notificationsRead", {
      detail: { userId },
    }),
  );
}
