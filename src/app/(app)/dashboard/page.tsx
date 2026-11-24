"use client";

import {
  Activity,
  ArrowUpRight,
  BadgeCheck,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FileEdit,
  FileSpreadsheet,
  FileText,
  Plus,
  UploadCloud,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

type UserRole = "Administrativo" | "Docente";
type EventKind = "upload" | "edit" | "snies" | "approved-report" | "approved-snies";

type CalendarEvent = {
  id: string;
  date: string;
  kind: EventKind;
  title: string;
  detail: string;
};

type DemoUser = {
  id: string;
  name: string;
  email: string;
  role: UserRole;
};

type ActivityRecord = {
  id?: string;
  code?: string;
  name?: string;
  responsible?: string;
  ownerId?: string;
  ownerEmail?: string;
  ownerName?: string;
  createdById?: string;
  createdByEmail?: string;
  createdByName?: string;
  startDate?: string;
  endDate?: string;
  department?: string;
  type?: string;
  status?: string;
  createdAt?: string;
};

type ReportRecord = {
  id?: string;
  code?: string;
  fileTitle?: string;
  name?: string;
  responsible?: string;
  ownerId?: string;
  ownerEmail?: string;
  ownerName?: string;
  createdById?: string;
  createdByEmail?: string;
  createdByName?: string;
  department?: string;
  status?: string;
  updatedAt?: string;
  createdAt?: string;
  localSaved?: boolean;
  uploaded?: boolean;
};

type SniesEvent = {
  id?: string;
  activityName?: string;
  startDate?: string;
  endDate?: string;
  status?: string;
  createdAt?: string;
  updatedAt?: string;
  createdById?: string;
  createdByName?: string;
  createdByEmail?: string;
};

type SniesRecord = {
  id?: string;
  code?: string;
  fileTitle?: string;
  updatedAt?: string;
  createdAt?: string;
  events?: SniesEvent[];
  changeRequests?: Array<{ status?: string }>;
};

type RecentDocument = {
  id: string;
  label: string;
  document: string;
  activity: string;
  status: string;
  kind: EventKind;
  date: string;
  href: string;
  actionLabel: string;
};

const ACTIVITY_STORAGE_KEY = "cesmag-local-activities";
const REPORT_STORAGE_KEY = "cesmag-local-reports";
const SNIES_STORAGE_KEY = "cesmag-local-snies";
const ROLE_STORAGE_KEY = "cesmag-demo-role";

const eventMeta: Record<EventKind, { label: string; icon: typeof UploadCloud; className: string }> = {
  upload: { label: "Archivo subido", icon: UploadCloud, className: "event-upload" },
  edit: { label: "Archivo editado", icon: FileEdit, className: "event-edit" },
  snies: { label: "SNIES", icon: FileSpreadsheet, className: "event-snies" },
  "approved-report": { label: "Informe confirmado", icon: BadgeCheck, className: "event-approved-report" },
  "approved-snies": { label: "SNIES validado", icon: BadgeCheck, className: "event-approved-snies" },
};

const initialDashboard = {
  ready: false,
  role: "Administrativo" as UserRole,
  userName: "Ana Rodríguez",
  activities: [] as ActivityRecord[],
  reports: [] as ReportRecord[],
  sniesRecords: [] as SniesRecord[],
  calendarEvents: [] as CalendarEvent[],
  recentDocuments: [] as RecentDocument[],
  todayLabel: "Panel institucional",
};

function readStorageArray<T>(key: string): T[] {
  if (typeof window === "undefined") return [];
  try {
    const parsed = JSON.parse(window.localStorage.getItem(key) ?? "[]") as unknown;
    return Array.isArray(parsed) ? parsed as T[] : [];
  } catch {
    return [];
  }
}

function readDemoUser(): DemoUser {
  if (typeof window === "undefined") {
    return { id: "admin-ana", name: "Ana Rodríguez", email: "administrativo@unicesmag.edu.co", role: "Administrativo" };
  }

  const role: UserRole = window.localStorage.getItem(ROLE_STORAGE_KEY) === "Docente" ? "Docente" : "Administrativo";
  const defaultUser = role === "Administrativo"
    ? { id: "admin-ana", name: "Ana Rodríguez", email: "administrativo@unicesmag.edu.co" }
    : { id: "docente-demo", name: "Docente de prueba", email: "docente@unicesmag.edu.co" };

  return {
    role,
    id: role === "Administrativo" ? defaultUser.id : window.localStorage.getItem("cesmag-demo-user-id") || defaultUser.id,
    name: role === "Administrativo" ? defaultUser.name : window.localStorage.getItem("cesmag-demo-user-name") || defaultUser.name,
    email: role === "Administrativo" ? defaultUser.email : window.localStorage.getItem("cesmag-demo-user-email") || defaultUser.email,
  };
}

function normalize(value: string | undefined) {
  return value?.trim().toLowerCase() || "";
}

function belongsToUser(record: { ownerId?: string; ownerEmail?: string; ownerName?: string; createdById?: string; createdByEmail?: string; createdByName?: string; responsible?: string }, user: DemoUser) {
  const userValues = [user.id, user.email, user.name].map(normalize).filter(Boolean);
  const recordValues = [record.ownerId, record.ownerEmail, record.ownerName, record.createdById, record.createdByEmail, record.createdByName, record.responsible].map(normalize).filter(Boolean);
  return recordValues.some((value) => userValues.includes(value));
}

function visibleSniesRecords(records: SniesRecord[], user: DemoUser) {
  if (user.role === "Administrativo") return records;

  return records
    .map((record) => ({
      ...record,
      events: (record.events || []).filter((event) => belongsToUser({
        createdById: event.createdById,
        createdByEmail: event.createdByEmail,
        createdByName: event.createdByName,
      }, user)),
    }))
    .filter((record) => (record.events || []).length > 0);
}

function dateKey(value: string | undefined) {
  if (!value) return "";
  const match = value.match(/^\d{4}-\d{2}-\d{2}/);
  if (match) return match[0];
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "";
  return `${parsed.getFullYear()}-${String(parsed.getMonth() + 1).padStart(2, "0")}-${String(parsed.getDate()).padStart(2, "0")}`;
}

function dateTime(value: string | undefined) {
  const key = dateKey(value);
  if (!key) return 0;
  const parsed = new Date(`${key}T12:00:00`);
  return Number.isNaN(parsed.getTime()) ? 0 : parsed.getTime();
}

function formatDate(value: string | undefined) {
  const key = dateKey(value);
  if (!key) return "Sin fecha";
  return new Intl.DateTimeFormat("es-CO", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "America/Bogota",
  }).format(new Date(`${key}T12:00:00`));
}

function formatMonth(value: Date) {
  return new Intl.DateTimeFormat("es-CO", { month: "long", year: "numeric", timeZone: "America/Bogota" }).format(value);
}

function formatToday() {
  return new Intl.DateTimeFormat("es-CO", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "America/Bogota",
  }).format(new Date());
}

function statusClass(status: string | undefined) {
  const value = normalize(status);
  if (value.includes("borrador") || value.includes("pendiente") || value.includes("cambio")) return "pending";
  if (value.includes("revisi") || value.includes("validaci")) return "review";
  return "";
}

function activityStatus(record: ActivityRecord) {
  if (record.status?.trim()) return record.status;
  const endDate = dateTime(record.endDate);
  return endDate && endDate < Date.now() ? "Finalizada" : "Activa";
}

function reportStatus(record: ReportRecord) {
  if (record.status?.trim()) return record.status;
  if (record.uploaded) return "Confirmado";
  if (record.localSaved) return "En edición";
  return "Pendiente";
}

function sniesStatus(status: string | undefined) {
  if (status === "validated") return "Validado";
  if (status === "changes_requested") return "Cambios solicitados";
  return "Pendiente de validación";
}

function buildCalendarEvents(activities: ActivityRecord[], reports: ReportRecord[], sniesRecords: SniesRecord[]) {
  const events: CalendarEvent[] = [];

  activities.forEach((record, index) => {
    const date = dateKey(record.startDate || record.createdAt);
    if (date) {
      events.push({
        id: `activity-${record.id || index}`,
        date,
        kind: "edit",
        title: record.name || "Actividad sin nombre",
        detail: `Actividad · ${activityStatus(record)}`,
      });
    }
  });

  reports.forEach((record, index) => {
    const date = dateKey(record.updatedAt || record.createdAt);
    if (date) {
      const confirmed = Boolean(record.uploaded);
      events.push({
        id: `report-${record.id || index}`,
        date,
        kind: confirmed ? "approved-report" : "upload",
        title: record.fileTitle || record.name || "Informe sin título",
        detail: `Informe · ${reportStatus(record)}`,
      });
    }
  });

  sniesRecords.forEach((record, recordIndex) => {
    (record.events || []).forEach((event, eventIndex) => {
      const date = dateKey(event.startDate || event.createdAt || record.updatedAt);
      if (!date) return;
      const validated = event.status === "validated";
      events.push({
        id: `snies-${record.id || recordIndex}-${event.id || eventIndex}`,
        date,
        kind: validated ? "approved-snies" : "snies",
        title: `SNIES · ${event.activityName || record.fileTitle || "Evento"}`,
        detail: `Registro · ${sniesStatus(event.status)}`,
      });
    });
  });

  return events.sort((left, right) => left.date.localeCompare(right.date));
}

function buildRecentDocuments(reports: ReportRecord[], sniesRecords: SniesRecord[]) {
  const documents: RecentDocument[] = [];

  reports.forEach((record, index) => {
    const recordId = record.id || String(index);
    documents.push({
      id: `report-${recordId}`,
      label: record.uploaded ? "Informe confirmado" : "Informe reciente",
      document: record.fileTitle || record.name || "Informe sin título",
      activity: record.name || "Informe de actividad",
      status: reportStatus(record),
      kind: record.uploaded ? "approved-report" : "upload",
      date: record.updatedAt || record.createdAt || "",
      href: record.id ? `/informes?record=${encodeURIComponent(record.id)}` : "/informes",
      actionLabel: "Abrir informe",
    });
  });

  sniesRecords.forEach((record, index) => {
    const events = record.events || [];
    if (!events.length) {
      documents.push({
        id: `snies-${record.id || index}`,
        label: "SNIES reciente",
        document: record.fileTitle || "Archivo SNIES",
        activity: "Archivo sin eventos",
        status: "Sin eventos",
        kind: "snies",
        date: record.updatedAt || record.createdAt || "",
        href: record.id ? `/snies?record=${encodeURIComponent(record.id)}` : "/snies",
        actionLabel: "Abrir SNIES",
      });
      return;
    }

    events.forEach((event, eventIndex) => {
      const eventId = event.id || String(eventIndex);
      const validated = event.status === "validated";
      documents.push({
        id: `snies-${record.id || index}-${eventId}`,
        label: validated ? "SNIES validado" : "Evento SNIES",
        document: record.fileTitle || "Archivo SNIES",
        activity: event.activityName || "Evento sin nombre",
        status: sniesStatus(event.status),
        kind: validated ? "approved-snies" : "snies",
        date: event.updatedAt || event.createdAt || record.updatedAt || record.createdAt || "",
        href: record.id && event.id
          ? `/snies?record=${encodeURIComponent(record.id)}&event=${encodeURIComponent(event.id)}`
          : record.id
            ? `/snies?record=${encodeURIComponent(record.id)}`
            : "/snies",
        actionLabel: "Abrir evento",
      });
    });
  });

  return documents.sort((left, right) => dateTime(right.date) - dateTime(left.date)).slice(0, 4);
}

function buildDashboardState(user: DemoUser) {
  const activities = readStorageArray<ActivityRecord>(ACTIVITY_STORAGE_KEY)
    .filter((record) => user.role === "Administrativo" || belongsToUser(record, user));
  const reports = readStorageArray<ReportRecord>(REPORT_STORAGE_KEY)
    .filter((record) => user.role === "Administrativo" || belongsToUser(record, user));
  const sniesRecords = visibleSniesRecords(readStorageArray<SniesRecord>(SNIES_STORAGE_KEY), user);

  return {
    ready: true,
    role: user.role,
    userName: user.name,
    activities,
    reports,
    sniesRecords,
    calendarEvents: buildCalendarEvents(activities, reports, sniesRecords),
    recentDocuments: buildRecentDocuments(reports, sniesRecords),
    todayLabel: formatToday(),
  };
}

function dateParts(value: string | undefined) {
  const key = dateKey(value);
  if (!key) return { day: "—", month: "" };
  const date = new Date(`${key}T12:00:00`);
  return {
    day: String(date.getDate()),
    month: new Intl.DateTimeFormat("es-CO", { month: "short", timeZone: "America/Bogota" }).format(date).replace(".", ""),
  };
}

function DashboardCalendar({ events, initialDate }: { events: CalendarEvent[]; initialDate: string }) {
  const [viewDate, setViewDate] = useState(() => new Date(`${initialDate}T12:00:00`));
  const [selectedDate, setSelectedDate] = useState(initialDate);

  const days = useMemo(() => {
    const firstDay = new Date(viewDate.getFullYear(), viewDate.getMonth(), 1);
    const offset = (firstDay.getDay() + 6) % 7;
    const totalDays = new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 0).getDate();
    return Array.from({ length: offset + totalDays }, (_, index) => {
      if (index < offset) return null;
      return new Date(viewDate.getFullYear(), viewDate.getMonth(), index - offset + 1);
    });
  }, [viewDate]);

  const selectedEvents = events.filter((event) => event.date === selectedDate);
  const monthLabel = formatMonth(viewDate);

  function moveMonth(direction: number) {
    setViewDate((current) => new Date(current.getFullYear(), current.getMonth() + direction, 1));
    setSelectedDate("");
  }

  return (
    <section className="card calendar-panel">
      <div className="calendar-heading">
        <div>
          <div className="eyebrow">Trazabilidad del usuario</div>
          <h2><CalendarDays size={19} /> Calendario de actividad</h2>
          <p>Consulta cuándo se registraron, editaron o confirmaron tus documentos visibles.</p>
        </div>
        <div className="calendar-nav" aria-label="Cambiar mes">
          <button className="icon-button" type="button" onClick={() => moveMonth(-1)} aria-label="Mes anterior"><ChevronLeft size={17} /></button>
          <strong>{monthLabel}</strong>
          <button className="icon-button" type="button" onClick={() => moveMonth(1)} aria-label="Mes siguiente"><ChevronRight size={17} /></button>
        </div>
      </div>

      <div className="calendar-layout">
        <div className="calendar-grid-wrap">
          <div className="calendar-weekdays">{["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"].map((day) => <span key={day}>{day}</span>)}</div>
          <div className="calendar-grid">
            {days.map((day, index) => {
              if (!day) return <div className="calendar-day empty" key={`empty-${index}`} />;
              const key = `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, "0")}-${String(day.getDate()).padStart(2, "0")}`;
              const dayEvents = events.filter((event) => event.date === key);
              const isSelected = selectedDate === key;
              return (
                <button className={`calendar-day ${isSelected ? "selected" : ""} ${dayEvents.length ? "has-day-events" : ""}`} type="button" key={key} onClick={() => setSelectedDate(key)} aria-label={`${formatDate(key)}${dayEvents.length ? `, ${dayEvents.length} eventos` : ""}`}>
                  <span>{day.getDate()}</span>
                  {dayEvents.length > 0 && <i className="day-dots" aria-hidden="true">{dayEvents.slice(0, 3).map((event) => <b className={eventMeta[event.kind].className} key={event.id} />)}</i>}
                </button>
              );
            })}
          </div>
          <div className="calendar-legend">
            {Object.entries(eventMeta).map(([kind, meta]) => <span key={kind}><i className={`legend-dot ${meta.className}`} />{meta.label}</span>)}
          </div>
        </div>

        {selectedEvents.length > 0 && (
          <aside className="calendar-events" aria-live="polite">
            <div className="calendar-events-heading"><span>Actividad del día</span><strong>{formatDate(selectedDate)}</strong></div>
            <div className="calendar-event-list">
              {selectedEvents.map((event) => {
                const meta = eventMeta[event.kind];
                const Icon = meta.icon;
                return <article className="calendar-event" key={event.id}><div className={`calendar-event-icon ${meta.className}`}><Icon size={16} /></div><div><strong>{event.title}</strong><p>{event.detail}</p><span>{meta.label}</span></div></article>;
              })}
            </div>
          </aside>
        )}
      </div>
    </section>
  );
}

export default function DashboardPage() {
  const [dashboard, setDashboard] = useState(initialDashboard);

  useEffect(() => {
    function hydrateDashboard() {
      setDashboard(buildDashboardState(readDemoUser()));
    }

    hydrateDashboard();
    window.addEventListener("cesmag-role-change", hydrateDashboard);
    window.addEventListener("focus", hydrateDashboard);
    return () => {
      window.removeEventListener("cesmag-role-change", hydrateDashboard);
      window.removeEventListener("focus", hydrateDashboard);
    };
  }, []);

  const counts = useMemo(() => {
    const activeActivities = dashboard.activities.filter((record) => {
      const status = normalize(activityStatus(record));
      return !status.includes("final") && !status.includes("inactiv") && !status.includes("borrador");
    }).length;
    const reportConfirmed = dashboard.reports.filter((record) => Boolean(record.uploaded) || normalize(record.status).includes("aprob")).length;
    const reportReview = dashboard.reports.filter((record) => !record.uploaded && Boolean(record.localSaved)).length;
    const reportPending = dashboard.reports.length - reportConfirmed;
    const sniesEvents = dashboard.sniesRecords.flatMap((record) => record.events || []);
    const sniesValidated = sniesEvents.filter((event) => event.status === "validated").length;

    return {
      activeActivities,
      inactiveActivities: Math.max(0, dashboard.activities.length - activeActivities),
      reportConfirmed,
      reportReview,
      reportPending,
      sniesTotal: sniesEvents.length,
      sniesValidated,
      sniesPending: Math.max(0, sniesEvents.length - sniesValidated),
    };
  }, [dashboard.activities, dashboard.reports, dashboard.sniesRecords]);

  const recentActivities = useMemo(() => [...dashboard.activities]
    .sort((left, right) => dateTime(right.startDate || right.createdAt) - dateTime(left.startDate || left.createdAt))
    .slice(0, 4), [dashboard.activities]);

  const calendarAnchor = dashboard.calendarEvents[0]?.date || "2026-11-20";
  const firstName = dashboard.userName.split(" ")[0] || dashboard.userName;
  const scope = dashboard.role === "Administrativo" ? "del archivo institucional" : "de tus registros";

  return (
    <div className="content">
      <div className="page-header">
        <div><div className="eyebrow">{dashboard.todayLabel} · {dashboard.role}</div><h1>Buenos días, {firstName}</h1></div>
        <div className="top-actions">
          <a className="primary" href="/actividades"><Plus size={17} /> Nueva actividad</a>
          {dashboard.role === "Administrativo" && <a className="secondary" href="/admin"><FileSpreadsheet size={16} /> Administración</a>}
        </div>
      </div>

      <section className="cards dashboard-stats" aria-label={`Resumen ${scope}`}>
        <article className="card stat stat-detail">
          <div className="stat-head"><span>Actividades</span><div className="stat-icon"><Activity size={18} /></div></div>
          <div className="stat-main"><strong>{dashboard.activities.length}</strong><span>registros visibles {scope}</span></div>
          <div className="stat-breakdown"><span><b>{counts.activeActivities}</b> Activas</span><span><b>{counts.inactiveActivities}</b> Inactivas</span></div>
        </article>
        <article className="card stat stat-detail">
          <div className="stat-head"><span>Informes</span><div className="stat-icon stat-icon-warm"><FileText size={18} /></div></div>
          <div className="stat-main"><strong>{dashboard.reports.length}</strong><span>totales visibles {scope}</span></div>
          <div className="stat-breakdown"><span><b>{counts.reportPending}</b> Pendientes</span><span><b>{counts.reportConfirmed}</b> Confirmados</span></div>
        </article>
        <article className="card stat stat-detail">
          <div className="stat-head"><span>Informes confirmados</span><div className="stat-icon stat-icon-green"><CheckCircle2 size={18} /></div></div>
          <div className="stat-main"><strong>{counts.reportConfirmed}</strong><span>{dashboard.role === "Administrativo" ? "confirmados en el archivo" : "para el usuario actual"}</span></div>
          <div className="stat-breakdown"><span><b>{counts.reportConfirmed}</b> Confirmados</span><span><b>{counts.reportReview}</b> En edición</span></div>
        </article>
        <article className="card stat stat-detail">
          <div className="stat-head"><span>SNIES</span><div className="stat-icon stat-icon-gold"><FileSpreadsheet size={18} /></div></div>
          <div className="stat-main"><strong>{counts.sniesTotal}</strong><span>eventos visibles {scope}</span></div>
          <div className="stat-breakdown"><span><b>{counts.sniesValidated}</b> Validados</span><span><b>{counts.sniesPending}</b> Pendientes</span></div>
        </article>
      </section>

      <div className="grid-2">
        <section className="card panel">
          <div className="section-heading"><h2>Actividades recientes</h2><a href="/actividades">Ver todas</a></div>
          {recentActivities.length ? recentActivities.map((record, index) => {
            const parts = dateParts(record.startDate || record.createdAt);
            const status = activityStatus(record);
            return <div className="activity-row" key={record.id || `${record.name}-${index}`}><div className="date-box"><strong>{parts.day}</strong>{parts.month}</div><div><strong>{record.name || "Actividad sin nombre"}</strong><div className="eyebrow">{record.department || "Sin dependencia"}</div></div><span className={`status ${statusClass(status)}`}>{status}</span></div>;
          }) : <div className="document-empty">{dashboard.ready ? "No hay actividades visibles para este usuario." : "Cargando actividades…"}</div>}
        </section>
        <section className="card panel">
          <div className="section-heading"><h2>Documentos recientes</h2><a href="/informes">Ver todos</a></div>
          {dashboard.recentDocuments.length ? dashboard.recentDocuments.map((document) => {
            const meta = eventMeta[document.kind];
            const Icon = meta.icon;
            return <div className="activity-row recent-document-row" key={document.id}><div className={`stat-icon ${document.kind === "snies" || document.kind === "approved-snies" ? "stat-icon-gold" : document.kind === "upload" ? "" : "stat-icon-warm"}`.trim()}><Icon size={17} /></div><div><strong>{document.label}</strong><div className="eyebrow">{document.document} · {document.activity}</div></div><div className="recent-document-actions"><span className={`status ${statusClass(document.status)}`}>{document.status}</span><Link className="document-open-link" href={document.href}>{document.actionLabel}<ArrowUpRight size={14} /></Link></div></div>;
          }) : <div className="document-empty">{dashboard.ready ? "No hay documentos visibles para este usuario." : "Cargando documentos…"}</div>}
        </section>
      </div>

      <DashboardCalendar key={`${dashboard.ready ? "ready" : "initial"}-${calendarAnchor}`} events={dashboard.calendarEvents} initialDate={calendarAnchor} />
    </div>
  );
}
