import { useContext, useEffect, useMemo, useRef, useState } from "react";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  MapPin,
  Plus,
  Pencil,
  Trash2,
  RefreshCw,
  X,
} from "lucide-react";

import { AuthContext } from "../../contexts/AuthContext";

import { calendarApi } from "./calendarApi";

import {
  dateKey,
  shiftMonth,
  shiftDay,
  monthDays,
  dayStart,
  toUtc,
  localInput,
  eventsForDay,
  formatTime,
  formatDay,
  formatEventTime,
} from "./calendarDate";

import "./Calendar.scss";

const WEEKDAYS = ["Thứ 2", "Thứ 3", "Thứ 4", "Thứ 5", "Thứ 6", "Thứ 7", "CN"];

const COLORS = ["navy", "green", "ochre", "purple", "slate"];

function monthLabel(month) {
  const [year, number] = month.split("-");

  return `Tháng ${Number(number)}, ${year}`;
}

function ScheduleForm({
  form,
  setForm,
  classes,
  onClose,
  onSubmit,
  busy,
  error,
}) {
  const edit = Boolean(form.id);

  const titleRef = useRef(null);

  useEffect(() => {
    titleRef.current?.focus();
  }, []);

  const field = (name) => ({
    value: form[name],
    onChange: (event) =>
      setForm((previous) => ({
        ...previous,
        [name]: event.target.value,
      })),
    disabled: busy,
  });

  return (
    <section className="cal-panel cal-form-panel">
      <div className="cal-panel-header">
        <h2>{edit ? "Chỉnh sửa buổi học" : "Thêm buổi học"}</h2>

        <button
          type="button"
          className="cal-icon"
          aria-label="Đóng biểu mẫu"
          disabled={busy}
          onClick={onClose}
        >
          <X size={18} />
        </button>
      </div>

      <form className="cal-form" onSubmit={onSubmit}>
        {error && (
          <p className="cal-error" role="alert">
            {error}
          </p>
        )}

        <label>
          Lớp học *
          <select {...field("classroomId")} disabled={edit || busy} required>
            <option value="">Chọn lớp học</option>

            {classes.map((classroom) => (
              <option key={classroom.id} value={classroom.id}>
                {classroom.name}
              </option>
            ))}
          </select>
        </label>

        <label>
          Tiêu đề *
          <input
            ref={titleRef}
            {...field("title")}
            maxLength={150}
            placeholder="Nhập tiêu đề buổi học"
            required
          />
        </label>

        <label>
          Bắt đầu *
          <input {...field("start")} type="datetime-local" required />
        </label>

        <label>
          Kết thúc *
          <input {...field("end")} type="datetime-local" required />
        </label>

        <small>Thời gian Việt Nam (UTC+7).</small>

        <label>
          Phòng học / địa điểm
          <input
            {...field("location")}
            maxLength={150}
            placeholder="Ví dụ: 102T5"
          />
        </label>

        <label>
          Nội dung buổi học
          <textarea
            {...field("description")}
            rows={4}
            maxLength={1000}
            placeholder="Nhập nội dung hoặc ghi chú"
          />
        </label>

        <div className="cal-form-actions">
          <button
            type="button"
            className="cal-button"
            disabled={busy}
            onClick={onClose}
          >
            Hủy
          </button>

          <button type="submit" className="cal-button primary" disabled={busy}>
            {busy ? "Đang lưu..." : "Lưu lịch học"}
          </button>
        </div>
      </form>
    </section>
  );
}

export default function Calendar() {
  const { user, token } = useContext(AuthContext);

  const queryClient = useQueryClient();

  const today = dateKey();

  const [month, setMonth] = useState(() => today.slice(0, 7) + "-01");

  const [selected, setSelected] = useState(today);

  const [classFilter, setClassFilter] = useState("");

  const [form, setForm] = useState(null);

  const [validation, setValidation] = useState("");

  const days = useMemo(() => monthDays(month), [month]);

  const queryKey = ["class-calendar", user?.id, month];

  const calendar = useQuery({
    queryKey,

    queryFn: ({ signal }) =>
      calendarApi.list(
        token,
        dayStart(days[0]),
        dayStart(shiftDay(days[41], 1)),
        signal,
      ),

    enabled: Boolean(token && user?.id),

    staleTime: 20000,

    retry: (count, error) =>
      ![400, 401, 403, 404].includes(error.status) && count < 1,
  });

  const classrooms = calendar.data?.classrooms ?? [];

  const managed = classrooms.filter((classroom) => classroom.canManage);

  const events = (calendar.data?.events ?? []).filter(
    (event) => !classFilter || event.classroomId === classFilter,
  );

  const classColor = (id) =>
    COLORS[
      Math.max(
        0,
        classrooms.findIndex((classroom) => classroom.id === id),
      ) % COLORS.length
    ];

  const selectedEvents = eventsForDay(events, selected);

  const save = useMutation({
    mutationFn: ({ id, body }) =>
      id
        ? calendarApi.update(token, id, body)
        : calendarApi.create(token, body),

    onSuccess: (_, { body }) => {
      const key = dateKey(body.startAtUtc);

      setMonth(key.slice(0, 7) + "-01");

      setSelected(key);

      setForm(null);

      setClassFilter("");

      queryClient.invalidateQueries({
        queryKey: ["class-calendar", user?.id],
      });
    },
  });

  const remove = useMutation({
    mutationFn: (id) => calendarApi.remove(token, id),

    onSuccess: () => {
      setForm(null);

      queryClient.invalidateQueries({
        queryKey: ["class-calendar", user?.id],
      });
    },
  });

  const busy = save.isPending || remove.isPending;

  function chooseDay(key) {
    setSelected(key);

    setMonth(key.slice(0, 7) + "-01");
  }

  function newSchedule() {
    const classroomId = managed.some(
      (classroom) => classroom.id === classFilter,
    )
      ? classFilter
      : (managed[0]?.id ?? "");

    save.reset();

    remove.reset();

    setValidation("");

    setForm({
      classroomId,
      title: "",
      start: selected + "T08:00",
      end: selected + "T09:00",
      location: "",
      description: "",
    });
  }

  function editSchedule(event) {
    save.reset();

    remove.reset();

    setValidation("");

    setForm({
      id: event.id,
      classroomId: event.classroomId,
      title: event.title,
      start: localInput(event.startAtUtc),
      end: localInput(event.endAtUtc),
      location: event.location ?? "",
      description: event.description ?? "",
    });
  }

  function submit(event) {
    event.preventDefault();

    if (!form || busy) return;

    setValidation("");

    if (!form.title.trim() || !form.classroomId) {
      setValidation("Vui lòng nhập đầy đủ thông tin.");

      return;
    }

    let startAtUtc;
    let endAtUtc;

    try {
      startAtUtc = toUtc(form.start);

      endAtUtc = toUtc(form.end);
    } catch {
      setValidation("Ngày giờ không hợp lệ.");

      return;
    }

    const duration = Date.parse(endAtUtc) - Date.parse(startAtUtc);

    if (duration <= 0 || duration > 86400000) {
      setValidation(
        "Giờ kết thúc phải sau giờ bắt đầu. Buổi học tối đa 24 giờ.",
      );

      return;
    }

    save.mutate({
      id: form.id,

      body: {
        classroomId: form.classroomId,
        title: form.title.trim(),
        startAtUtc,
        endAtUtc,
        location: form.location.trim() || null,
        description: form.description.trim() || null,
      },
    });
  }

  function deleteSchedule(event) {
    if (busy || !window.confirm(`Xóa buổi học "${event.title}"?`)) {
      return;
    }

    remove.mutate(event.id);
  }

  return (
    <div className="cal-root">
      <header className="cal-header">
        <div>
          <h1>Lịch học</h1>

          <p>Theo dõi thời gian học, địa điểm và các buổi học của bạn.</p>
        </div>

        {managed.length > 0 && !form && (
          <button
            type="button"
            className="cal-button primary"
            disabled={busy}
            onClick={newSchedule}
          >
            <Plus size={16} />
            Thêm lịch học
          </button>
        )}
      </header>

      <div className="cal-layout">
        <section className="cal-panel">
          <div className="cal-toolbar">
            <div className="cal-month">
              <button
                type="button"
                className="cal-icon"
                aria-label="Tháng trước"
                disabled={busy}
                onClick={() => chooseDay(shiftMonth(month, -1))}
              >
                <ChevronLeft size={19} />
              </button>

              <h2>{monthLabel(month)}</h2>

              <button
                type="button"
                className="cal-icon"
                aria-label="Tháng sau"
                disabled={busy}
                onClick={() => chooseDay(shiftMonth(month, 1))}
              >
                <ChevronRight size={19} />
              </button>
            </div>

            <div className="cal-controls">
              <button
                type="button"
                className="cal-button"
                disabled={busy}
                onClick={() => chooseDay(today)}
              >
                Hôm nay
              </button>

              <select
                aria-label="Lọc lớp học"
                value={classFilter}
                onChange={(event) => setClassFilter(event.target.value)}
              >
                <option value="">Tất cả lớp học</option>

                {classrooms.map((classroom) => (
                  <option key={classroom.id} value={classroom.id}>
                    {classroom.name}
                  </option>
                ))}
              </select>

              <button
                type="button"
                className="cal-icon"
                aria-label="Tải lại lịch"
                disabled={calendar.isFetching || busy}
                onClick={() => calendar.refetch()}
              >
                <RefreshCw size={16} />
              </button>
            </div>
          </div>

          {calendar.isError && (
            <p className="cal-error cal-notice" role="alert">
              {calendar.error.message}
            </p>
          )}

          {calendar.isFetching && (
            <p className="cal-loading" role="status">
              Đang tải lịch học...
            </p>
          )}

          <div className="cal-grid">
            {WEEKDAYS.map((day) => (
              <div className="cal-weekday" key={day}>
                {day}
              </div>
            ))}

            {days.map((day) => {
              const items = eventsForDay(events, day);

              const outside = day.slice(0, 7) !== month.slice(0, 7);

              return (
                <button
                  type="button"
                  key={day}
                  disabled={busy}
                  className={`cal-day
                    ${outside ? "outside" : ""}
                    ${day === today ? "today" : ""}
                    ${day === selected ? "selected" : ""}
                  `}
                  aria-label={`${formatDay(day)}, ${items.length} buổi học`}
                  aria-pressed={day === selected}
                  onClick={() => chooseDay(day)}
                >
                  <span className="cal-day-number">
                    {Number(day.slice(-2))}
                  </span>

                  <span className="cal-day-events">
                    {items.slice(0, 2).map((item) => (
                      <span
                        key={item.id}
                        className={`cal-event ${classColor(item.classroomId)}`}
                        title={`${item.classroomName} · ${item.title}`}
                      >
                        <span>
                          {dateKey(item.startAtUtc) === day
                            ? formatTime(item.startAtUtc)
                            : "Tiếp tục"}
                        </span>

                        {item.classroomName}
                      </span>
                    ))}

                    {items.length > 2 && (
                      <span className="cal-more">
                        +{items.length - 2} buổi học
                      </span>
                    )}
                  </span>

                  {items.length > 0 && (
                    <span className="cal-day-count">{items.length}</span>
                  )}
                </button>
              );
            })}
          </div>

          <footer className="cal-legend">
            {classrooms
              .filter(
                (classroom) => !classFilter || classroom.id === classFilter,
              )
              .map((classroom) => (
                <span key={classroom.id}>
                  <i className={classColor(classroom.id)} />

                  {classroom.name}
                </span>
              ))}

            {!classrooms.length && !calendar.isPending && !calendar.isError && (
              <span>Chưa có lớp học.</span>
            )}
          </footer>
        </section>

        <aside className="cal-side">
          <section className="cal-panel">
            <div className="cal-panel-header">
              <h2>
                <CalendarDays size={17} />

                {formatDay(selected)}
              </h2>
            </div>

            <div className="cal-day-summary">
              {selectedEvents.length} buổi học
            </div>

            {remove.isError && (
              <p className="cal-error cal-notice" role="alert">
                {remove.error.message}
              </p>
            )}

            {calendar.isPending ? (
              <p className="cal-empty">Đang tải...</p>
            ) : calendar.isError ? (
              <p className="cal-empty">Không tải được lịch.</p>
            ) : !selectedEvents.length ? (
              <div className="cal-empty">
                <CalendarDays size={28} />

                <p>Không có lịch học trong ngày.</p>
              </div>
            ) : (
              selectedEvents.map((event) => (
                <article key={event.id} className="cal-detail">
                  <span
                    className={`cal-class-name ${classColor(event.classroomId)}`}
                  >
                    {event.classroomName}
                  </span>

                  <h3>{event.title}</h3>

                  <p>
                    <Clock size={15} />

                    {formatEventTime(event)}
                  </p>

                  {event.location && (
                    <p>
                      <MapPin size={15} />

                      {event.location}
                    </p>
                  )}

                  {event.description && (
                    <p className="cal-description">{event.description}</p>
                  )}

                  {event.canManage && (
                    <div className="cal-detail-actions">
                      <button
                        type="button"
                        className="cal-button"
                        disabled={busy || Boolean(form)}
                        onClick={() => editSchedule(event)}
                      >
                        <Pencil size={13} />
                        Sửa
                      </button>

                      <button
                        type="button"
                        className="cal-button danger"
                        disabled={busy || Boolean(form)}
                        onClick={() => deleteSchedule(event)}
                      >
                        <Trash2 size={13} />
                        Xóa
                      </button>
                    </div>
                  )}
                </article>
              ))
            )}

            {managed.length > 0 && !form && (
              <div className="cal-side-footer">
                <button
                  type="button"
                  className="cal-button"
                  disabled={busy}
                  onClick={newSchedule}
                >
                  <Plus size={15} />
                  Thêm buổi học trong ngày
                </button>
              </div>
            )}
          </section>

          {form && (
            <ScheduleForm
              form={form}
              setForm={setForm}
              classes={managed}
              busy={busy}
              error={validation || save.error?.message}
              onClose={() => {
                setForm(null);

                save.reset();
              }}
              onSubmit={submit}
            />
          )}
        </aside>
      </div>
    </div>
  );
}
