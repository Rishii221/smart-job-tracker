import { useCallback, useMemo, useState } from "react";
import CalendarEventDialog from "../components/calendar/CalendarEventDialog.jsx";
import { statusColors } from "../data/dashboardData.js";
import { formatApplicationDate } from "../utils/applicationDate.js";
import {
  calendarCells,
  calendarEvents,
  formatCalendarDay,
  formatMonth,
  localDateKey,
  monthStart,
} from "../utils/calendarDates.js";
import styles from "./CalendarPage.module.css";

const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function EventButton({ event, onSelect }) {
  const { application } = event;
  return (
    <button
      type="button"
      className={`${styles.event} ${styles[application.status.toLowerCase()]}`}
      onClick={() => onSelect(event)}
      aria-label={`${event.type}: ${application.company}, ${application.title}`}
    >
      <span className={styles.eventType}>
        {event.type} · {application.status}
      </span>
      <span className={styles.eventName}>{application.company}</span>
    </button>
  );
}

export default function CalendarPage({ applications }) {
  const [month, setMonth] = useState(() => monthStart(new Date()));
  const [selectedDay, setSelectedDay] = useState(() =>
    localDateKey(new Date()),
  );
  const [status, setStatus] = useState("All");
  const [selectedEvent, setSelectedEvent] = useState(null);
  const today = localDateKey(new Date());
  const closeEvent = useCallback(() => setSelectedEvent(null), []);

  const events = useMemo(
    () =>
      calendarEvents(applications)
        .filter(
          (event) => status === "All" || event.application.status === status,
        )
        .sort(
          (a, b) =>
            a.date.localeCompare(b.date) ||
            a.application.company.localeCompare(b.application.company),
        ),
    [applications, status],
  );
  const byDay = useMemo(() => {
    const grouped = new Map();
    for (const event of events) {
      if (!grouped.has(event.date)) grouped.set(event.date, []);
      grouped.get(event.date).push(event);
    }
    return grouped;
  }, [events]);
  const cells = useMemo(() => calendarCells(month), [month]);
  const upcoming = events.filter(
    (event) =>
      event.type === "Interview" &&
      event.application.status === "Interview" &&
      event.date >= today,
  );
  const dayEvents = byDay.get(selectedDay) || [];
  const monthHasEvents = cells.some((date) => date && byDay.has(date));

  function changeMonth(offset) {
    const next = monthStart(month, offset);
    setMonth(next);
    setSelectedDay(localDateKey(next));
  }

  function goToday() {
    const now = new Date();
    setMonth(monthStart(now));
    setSelectedDay(localDateKey(now));
  }

  return (
    <>
      <header className={styles.header}>
        <div className={styles.breadcrumb}>
          Workspace <span aria-hidden="true">/</span> <strong>Calendar</strong>
        </div>
        <h1>Calendar</h1>
        <p>Review application dates and upcoming interviews.</p>
      </header>
      <div className={styles.content}>
        <section
          className={styles.calendarCard}
          aria-labelledby="calendar-month"
        >
          <div className={styles.toolbar}>
            <h2 id="calendar-month" aria-live="polite">
              {formatMonth(month)}
            </h2>
            <div className={styles.controls}>
              <button
                type="button"
                onClick={() => changeMonth(-1)}
                aria-label="Previous month"
              >
                ‹
              </button>
              <button type="button" onClick={goToday}>
                Today
              </button>
              <button
                type="button"
                onClick={() => changeMonth(1)}
                aria-label="Next month"
              >
                ›
              </button>
            </div>
            <label className={styles.filter}>
              Event status
              <select
                value={status}
                onChange={(event) => setStatus(event.target.value)}
              >
                <option value="All">All statuses</option>
                {Object.keys(statusColors).map((value) => (
                  <option key={value} value={value}>
                    {value}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <ul className={styles.legend} aria-label="Status colors">
            {Object.keys(statusColors).map((value) => (
              <li key={value}>
                <i
                  className={`${styles.legendDot} ${styles[value.toLowerCase()]}`}
                  aria-hidden="true"
                />
                {value}
              </li>
            ))}
          </ul>
          <div className={styles.grid}>
            {weekdays.map((day) => (
              <div className={styles.weekday} key={day}>
                {day}
              </div>
            ))}
            {cells.map((date, index) => {
              if (!date)
                return (
                  <div
                    key={`blank-${index}`}
                    className={styles.blank}
                    aria-hidden="true"
                  />
                );
              const entries = byDay.get(date) || [];
              return (
                <div
                  key={date}
                  className={`${styles.cell} ${selectedDay === date ? styles.selected : ""}`}
                >
                  <button
                    type="button"
                    className={`${styles.day} ${date === today ? styles.today : ""}`}
                    onClick={() => setSelectedDay(date)}
                    aria-label={formatCalendarDay(date)}
                    aria-current={date === today ? "date" : undefined}
                    aria-pressed={selectedDay === date}
                  >
                    {Number(date.slice(-2))}
                  </button>
                  <div className={styles.eventList}>
                    {entries.map((event) => (
                      <EventButton
                        key={event.id}
                        event={event}
                        onSelect={setSelectedEvent}
                      />
                    ))}
                  </div>
                  <div className={styles.dots} aria-hidden="true">
                    {entries.slice(0, 4).map((event) => (
                      <i
                        key={event.id}
                        className={
                          styles[event.application.status.toLowerCase()]
                        }
                      />
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
          {!monthHasEvents && (
            <p className={styles.empty}>
              No events match this month and status filter.
            </p>
          )}
        </section>
        <div className={styles.agendaGrid}>
          <section
            className={styles.agenda}
            aria-labelledby="selected-day-title"
          >
            <h2 id="selected-day-title">{formatCalendarDay(selectedDay)}</h2>
            {dayEvents.length ? (
              <ul>
                {dayEvents.map((event) => (
                  <li key={event.id}>
                    <EventButton event={event} onSelect={setSelectedEvent} />
                  </li>
                ))}
              </ul>
            ) : (
              <p className={styles.empty}>No events for this day.</p>
            )}
          </section>
          <section className={styles.agenda} aria-labelledby="upcoming-title">
            <h2 id="upcoming-title">Upcoming interviews</h2>
            {upcoming.length ? (
              <ul>
                {upcoming.map((event) => (
                  <li key={event.id}>
                    <EventButton event={event} onSelect={setSelectedEvent} />
                    <span className={styles.agendaDate}>
                      {formatApplicationDate(event.date)}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className={styles.empty}>
                No upcoming interviews match this filter.
              </p>
            )}
          </section>
        </div>
      </div>
      {selectedEvent && (
        <CalendarEventDialog event={selectedEvent} onClose={closeEvent} />
      )}
    </>
  );
}
