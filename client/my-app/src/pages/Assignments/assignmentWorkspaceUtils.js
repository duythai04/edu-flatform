export const PAGE_SIZE = 15;

const formatter = new Intl.DateTimeFormat("vi-VN", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Asia/Ho_Chi_Minh",
});

export function parseDueDate(value) {
  if (typeof value !== "string" || !value.trim()) {
    return null;
  }

  let raw = value.trim();

  // timestamp không có timezone được xem là UTC
  if (
    /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(raw) &&
    !/(Z|[+-]\d{2}:?\d{2})$/i.test(raw)
  ) {
    raw += "Z";
  }

  const result = new Date(raw);

  return Number.isNaN(result.getTime()) ? null : result;
}

export function formatDueDate(value) {
  const date = parseDueDate(value);

  return date ? formatter.format(date) : "Không có hạn nộp";
}

export function assignmentState(assignment, teacher, now = Date.now()) {
  const due = parseDueDate(assignment.dueDate);

  const past = Boolean(due && due.getTime() < now);

  if (teacher) {
    if (!due) {
      return "no-deadline";
    }

    return past ? "expired" : "open";
  }

  const status = String(assignment.submissionStatus ?? "").toLowerCase();

  if (status === "submitted" || status === "late" || status === "graded") {
    return status;
  }

  if (status === "missing" || status === "unsubmitted") {
    return past ? "overdue" : "todo";
  }

  return "unknown";
}

export const STATES = {
  open: {
    label: "Còn hạn",
    tone: "blue",
  },

  expired: {
    label: "Đã hết hạn",
    tone: "neutral",
  },

  "no-deadline": {
    label: "Không có hạn",
    tone: "neutral",
  },

  todo: {
    label: "Chưa nộp",
    tone: "ochre",
  },

  overdue: {
    label: "Quá hạn chưa nộp",
    tone: "red",
  },

  submitted: {
    label: "Đã nộp",
    tone: "green",
  },

  late: {
    label: "Nộp muộn",
    tone: "ochre",
  },

  graded: {
    label: "Đã chấm",
    tone: "green",
  },

  unknown: {
    label: "Chưa xác định",
    tone: "neutral",
  },
};

export function normalizeSearch(value) {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/gi, "d")
    .toLowerCase()
    .trim();
}

export function filterAssignments(
  items,
  { search, filter, sort, teacher, now },
) {
  const needle = normalizeSearch(search);

  return items
    .filter((item) => {
      const state = assignmentState(item, teacher, now);

      return (
        (filter === "all" || filter === state) &&
        normalizeSearch(item.title).includes(needle)
      );
    })
    .sort((a, b) => {
      if (sort === "title") {
        return String(a.title).localeCompare(String(b.title), "vi");
      }

      const aTime = parseDueDate(a.dueDate)?.getTime();

      const bTime = parseDueDate(b.dueDate)?.getTime();

      if (aTime === undefined && bTime === undefined) {
        return String(a.title).localeCompare(String(b.title), "vi");
      }

      if (aTime === undefined) return 1;

      if (bTime === undefined) return -1;

      return sort === "latest" ? bTime - aTime : aTime - bTime;
    });
}
