const DAY = 86400000;
const OFFSET = 7 * 3600000;

export const dateKey = (value = new Date()) =>
  new Date(new Date(value).getTime() + OFFSET).toISOString().slice(0, 10);

export const toUtc = (localValue) =>
  new Date(localValue + "+07:00").toISOString();

export const localInput = (value) =>
  new Date(new Date(value).getTime() + OFFSET).toISOString().slice(0, 16);

export const shiftDay = (key, amount) =>
  new Date(Date.parse(key + "T00:00:00Z") + amount * DAY)
    .toISOString()
    .slice(0, 10);

export function shiftMonth(key, amount) {
  const [year, month] = key.split("-").map(Number);

  return new Date(Date.UTC(year, month - 1 + amount, 1))
    .toISOString()
    .slice(0, 10);
}

export function monthDays(month) {
  const weekday = new Date(month + "T00:00:00Z").getUTCDay();

  const first = shiftDay(month, -((weekday + 6) % 7));

  return Array.from({ length: 42 }, (_, index) => shiftDay(first, index));
}

export const dayStart = (key) => toUtc(key + "T00:00");

export function eventsForDay(events, key) {
  const start = Date.parse(dayStart(key));

  const end = start + DAY;

  return events.filter(
    (event) =>
      Date.parse(event.startAtUtc) < end && Date.parse(event.endAtUtc) > start,
  );
}

export const formatTime = (value) =>
  new Intl.DateTimeFormat("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date(value));

export const formatDay = (key) =>
  new Intl.DateTimeFormat("vi-VN", {
    timeZone: "UTC",
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(key + "T00:00:00Z"));

export const formatEventTime = (event) => {
  const start = dateKey(event.startAtUtc);

  const end = dateKey(event.endAtUtc);

  const label = (key) => key.split("-").reverse().slice(0, 2).join("/");

  return start === end
    ? `${formatTime(event.startAtUtc)} – ${formatTime(event.endAtUtc)}`
    : `${formatTime(event.startAtUtc)} ${label(start)} – ${formatTime(event.endAtUtc)} ${label(end)}`;
};
