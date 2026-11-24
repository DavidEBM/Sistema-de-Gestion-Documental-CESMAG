"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import {
  CheckCircle2,
  Download,
  Eye,
  EyeOff,
  FilePlus2,
  FileSpreadsheet,
  Pencil,
  Plus,
  Redo2,
  RotateCcw,
  Save,
  Send,
  ShieldCheck,
  Settings2,
  Trash2,
  Undo2,
  UserPlus,
  X,
} from "lucide-react";
import { useFeedback } from "@/components/feedback/FeedbackProvider";
import {
  createEmptySniesRow,
  getSniesSelectOptions,
  SNIES_COLUMN_DEFINITIONS,
  type SniesFieldKind,
  type SniesRow,
  type SniesSelectKey,
} from "@/lib/snies-schema";

type ActivityOption = {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  department: string;
  objective: string;
  description: string;
  results: string;
  modality: string;
  createdAt: string;
};
type UserRole = "Administrativo" | "Docente";
type EventStatus = "draft" | "validated" | "changes_requested";
type EventMode = "idle" | "add" | "edit" | "validate";
type ChangeRequestKind = "reopen" | "data_change";
type PreviewMode = "actual" | "propuesta" | "comparar";

type SniesMember = {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  canAddEvents: boolean;
  canEditEvents: boolean;
};

type SniesChangeRequest = {
  id: string;
  eventId: string;
  requesterId: string;
  requesterName: string;
  requesterEmail: string;
  kind: ChangeRequestKind;
  fieldKey?: keyof SniesRow;
  message: string;
  status: "pending" | "approved" | "rejected";
  createdAt: string;
  resolvedAt?: string;
};

type SniesEvent = SniesRow & {
  id: string;
  status: EventStatus;
  validationNote: string;
  actualSnapshot: SniesRow | null;
  actualStatus: EventStatus | null;
  createdAt: string;
  updatedAt: string;
  createdById: string;
  createdByName: string;
  createdByEmail: string;
  createdByRole: UserRole;
};

type SniesRecord = {
  id: string;
  code: string;
  fileTitle: string;
  year: string;
  period: string;
  createdAt: string;
  updatedAt: string;
  localSaved: boolean;
  uploaded: boolean;
  events: SniesEvent[];
  members: SniesMember[];
  changeRequests: SniesChangeRequest[];
};

type StoredEvent = Partial<SniesEvent> & {
  name?: string;
  date?: string;
  department?: string;
  observations?: string;
};

type StoredMember = Partial<SniesMember>;
type StoredChangeRequest = Partial<SniesChangeRequest>;

type StoredSniesRecord = Omit<Partial<SniesRecord>, "events" | "members" | "changeRequests"> & StoredEvent & {
  events?: StoredEvent[];
  members?: StoredMember[];
  changeRequests?: StoredChangeRequest[];
};

type FormField = {
  key: keyof SniesRow;
  label: string;
  kind: SniesFieldKind;
  optionsKey?: SniesSelectKey;
  full?: boolean;
  multiline?: boolean;
  placeholder?: string;
  maxLength?: number;
  required?: boolean;
};

type SniesSection = {
  title: string;
  description: string;
  fields: readonly FormField[];
};

type PreviewFocus = { eventId: string; key: keyof SniesRow } | null;
type PreviewRow = { event: SniesEvent; actual: SniesRow | null; proposed: SniesRow };
type HistorySnapshot = { records: SniesRecord[]; selectedId: string | null; selectedEventId: string | null };
type HistoryState = { past: HistorySnapshot[]; future: HistorySnapshot[] };
type CreateMemberOption = SniesMember & { included: boolean };

const STORAGE_KEY = "cesmag-local-snies";
const ACTIVITY_STORAGE_KEY = "cesmag-local-activities";
const ROLE_STORAGE_KEY = "cesmag-demo-role";
const HISTORY_LIMIT = 80;

const fallbackActivities: ActivityOption[] = [
  { id: "activity-1", name: "Jornada de capacitación docente", startDate: "2026-11-18", endDate: "2026-11-18", department: "Vicerrectoría académica", objective: "Fortalecer las competencias docentes.", description: "", results: "", modality: "Presencial", createdAt: "2026-06-15T09:00:00.000Z" },
  { id: "activity-2", name: "Encuentro de investigación", startDate: "2026-11-21", endDate: "2026-11-21", department: "Investigación", objective: "Compartir resultados de investigación institucional.", description: "", results: "", modality: "Híbrida", createdAt: "2026-10-18T09:00:00.000Z" },
  { id: "activity-3", name: "Feria de ciencias", startDate: "2026-11-25", endDate: "2026-11-25", department: "Ciencias básicas", objective: "Acercar la ciencia a la comunidad universitaria.", description: "", results: "", modality: "Presencial", createdAt: "2026-02-12T09:00:00.000Z" },
];

const sniesSections: readonly SniesSection[] = [
  {
    title: "Identificación y periodo",
    description: "Define el periodo institucional y la dependencia que registra el evento.",
    fields: [
      { key: "year", label: "AÑO", kind: "select", optionsKey: "year", required: true },
      { key: "period", label: "PERÍODO", kind: "select", optionsKey: "period", required: true },
      { key: "program", label: "NOMBRE DEL PROGRAMA ACADÉMICO /DEPENDENCIA", kind: "select", optionsKey: "program", full: true, required: true },
    ],
  },
  {
    title: "Actividad y resultado",
    description: "Describe la actividad, su objetivo, desarrollo y producto verificable.",
    fields: [
      { key: "activityName", label: "NOMBRE DE LA ACTIVIDAD A DESARROLLAR", kind: "text", full: true, required: true, placeholder: "Escribe el nombre completo de la actividad" },
      { key: "objective", label: "OBJETIVO", kind: "text", multiline: true, full: true, required: true, placeholder: "¿Qué se busca lograr?" },
      { key: "description", label: "DESCRIPCIÓN", kind: "text", multiline: true, full: true, required: true, placeholder: "Describe el desarrollo de la actividad" },
      { key: "product", label: "PRODUCTO", kind: "text", multiline: true, full: true, required: true, placeholder: "Indica el producto o resultado entregable" },
      { key: "researchLine", label: "LÍNEA DE INVESTIGACIÓN", kind: "text", full: true },
    ],
  },
  {
    title: "Líneas de trabajo y entidad aliada",
    description: "Selecciona las líneas institucionales relacionadas con la actividad y registra la entidad aliada.",
    fields: [
      { key: "socialInteractionLine", label: "LINEA VINCULACIÓN E INTERACCIÓN SOCIAL Y COMUNITARIA", kind: "select", optionsKey: "socialInteractionLine", full: true },
      { key: "academicIntegrationLine", label: "LINEA DE INTEGRACIÓN ACADÉMICA", kind: "select", optionsKey: "academicIntegrationLine", full: true },
      { key: "socialProgramsLine", label: "LINEA DESARROLLO DE PROGRAMAS Y PROYECTOS SOCIALES", kind: "select", optionsKey: "socialProgramsLine", full: true },
      { key: "extensionLine", label: "LINEA DE EXTENSIÓN", kind: "select", optionsKey: "extensionLine", full: true },
      { key: "volunteeringLine", label: "LÍNEA DE VOLUNTARIADO", kind: "select", optionsKey: "volunteeringLine", full: true },
      { key: "socialTransformationLine", label: "LINEA DE TRANSFORMACIÓN SOCIAL", kind: "select", optionsKey: "socialTransformationLine", full: true },
      { key: "alliedOrganization", label: "NOMBRE DE LA ORGANIZACIÓN /ENTIDAD ALIADA", kind: "text", full: true },
      { key: "hasAgreement", label: "¿TIENE CONVENIO?", kind: "select", optionsKey: "hasAgreement", required: true },
    ],
  },
  {
    title: "Líder de la actividad",
    description: "Registra los datos de identificación y contacto de la persona líder.",
    fields: [
      { key: "identificationType", label: "TIPO DE IDENTIFICACIÓN", kind: "select", optionsKey: "identificationType", required: true },
      { key: "leaderId", label: "NÚMERO DE IDENTIFICACIÓN LÍDER", kind: "text", required: true },
      { key: "leaderFirstNames", label: "NOMBRE LÍDER", kind: "text", required: true, placeholder: "Uno o dos nombres" },
      { key: "leaderLastNames", label: "APELLIDO LÍDER", kind: "text", required: true, placeholder: "Uno o dos apellidos" },
      { key: "leaderPhone", label: "TELEFONO LÍDER", kind: "text", maxLength: 13, required: true, placeholder: "Máximo 13 dígitos" },
      { key: "leaderEmail", label: "EMAIL LÍDER", kind: "text", required: true, placeholder: "correo@institucional.edu.co" },
      { key: "leaderRole", label: "ROL LIDER", kind: "select", optionsKey: "leaderRole", required: true },
    ],
  },
  {
    title: "Fechas, áreas y financiación",
    description: "Completa la planeación temporal, el área de trabajo y las fuentes de financiación.",
    fields: [
      { key: "startDate", label: "FECHA DE INICIO D/M/A", kind: "date", required: true },
      { key: "endDate", label: "FECHA FINAL D/M/A", kind: "date", required: true },
      { key: "totalHours", label: "NÚMERO DE HORAS TOTALES DE TRABAJO", kind: "number", required: true, placeholder: "0" },
      { key: "workAreaId", label: "ID AREA TRABAJO", kind: "select", optionsKey: "workAreaId", full: true, required: true },
      { key: "nationalEntityId", label: "ID ENTIDAD NACIONAL", kind: "select", optionsKey: "nationalEntityId", full: true },
      { key: "nationalSourceId", label: "ID FUENTE NACIONAL", kind: "select", optionsKey: "nationalSourceId", full: true },
      { key: "fundingValue", label: "VALOR FINANCIACION", kind: "currency", placeholder: "0" },
      { key: "entitySectorId", label: "ID SECTOR ENTIDAD", kind: "select", optionsKey: "entitySectorId", full: true },
      { key: "populationConditionId", label: "ID POBLACION POR CONDICION", kind: "select", optionsKey: "populationConditionId", full: true },
      { key: "populationGroupId", label: "ID POBLACION POR GRUPO", kind: "select", optionsKey: "populationGroupId", full: true },
    ],
  },
  {
    title: "Participantes y evidencias",
    description: "Registra las cantidades de participantes, la modalidad y el enlace de evidencias.",
    fields: [
      { key: "participantsEarlyChildhood", label: "CANTIDAD PARTICIPANTES Primera infancia (0-5 años)", kind: "number", placeholder: "0" },
      { key: "participantsChildren", label: "CANTIDAD PARTICIPANTES Niñez (6-11 años)", kind: "number", placeholder: "0" },
      { key: "participantsYouth", label: "CANTIDAD PARTICIPANTES Jóvenes (12-26 años)", kind: "number", placeholder: "0" },
      { key: "participantsAdults", label: "CANTIDAD PARTICIPANTES Adultos (26-60 años)", kind: "number", placeholder: "0" },
      { key: "participantsOlderAdults", label: "CANTIDAD PARTICIPANTES Adultos mayores (mayor 60 años)", kind: "number", placeholder: "0" },
      { key: "studentsParticipants", label: "NÚMERO DE ESTUDIANTES PARTICIPANTES UNICESMAG", kind: "number", placeholder: "0" },
      { key: "graduatesParticipants", label: "NÚMERO DE EGRESADOS PARTICIPANTES UNICESMAG", kind: "number", placeholder: "0" },
      { key: "teachersParticipants", label: "NÚMERO DE DOCENTES PARTICIPANTES UNICESMAG", kind: "number", placeholder: "0" },
      { key: "administratorsParticipants", label: "NÚMERO DE ADMINISTRATIVOS PARTICIPANTES UNICESMAG", kind: "number", placeholder: "0" },
      { key: "externalParticipants", label: "NÚMERO DE EXTERNOS PARTICIPANTES", kind: "number", placeholder: "0" },
      { key: "modality", label: "MODALIDAD", kind: "select", optionsKey: "modality", required: true },
      { key: "evidenceLink", label: "LINK DE EVIDENCIAS", kind: "url", full: true, required: true, placeholder: "https://drive.google.com/..." },
    ],
  },
];

function normalizeOptionalFields(row: SniesRow): SniesRow {
  const next = { ...row };
  sniesSections.forEach((section) => section.fields.forEach((field) => {
    if (field.required) return;
    if ((field.kind === "text" || field.kind === "url") && !next[field.key].trim()) next[field.key] = "N/A";
    if ((field.kind === "number" || field.kind === "currency") && !next[field.key].trim()) next[field.key] = "0";
  }));
  return next;
}

function copySniesRow(source: Partial<SniesRow>, fallback = createEmptySniesRow()): SniesRow {
  const row = { ...fallback };
  (Object.keys(row) as Array<keyof SniesRow>).forEach((key) => {
    const value = source[key];
    if (typeof value === "string") row[key] = key === "fundingValue" ? formatFundingInput(value) : value;
  });
  return row;
}

function rowSnapshot(event: SniesEvent): SniesRow {
  return copySniesRow(event);
}

function makeId() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `snies-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function loadActivityOptions(): ActivityOption[] {
  if (typeof window === "undefined") return fallbackActivities;
  try {
    const stored = JSON.parse(window.localStorage.getItem(ACTIVITY_STORAGE_KEY) ?? "null") as Partial<ActivityOption>[] | null;
    return stored?.length
      ? stored.map((activity) => ({
        id: activity.id || makeId(),
        name: activity.name || "Actividad sin nombre",
        startDate: activity.startDate || "",
        endDate: activity.endDate ?? activity.startDate ?? "",
        department: activity.department || "Sin dependencia",
        objective: activity.objective || "",
        description: activity.description || "",
        results: activity.results || "",
        modality: activity.modality || "",
        createdAt: activity.createdAt || new Date().toISOString(),
      }))
      : fallbackActivities;
  } catch {
    return fallbackActivities;
  }
}

function loadRole(): UserRole {
  if (typeof window === "undefined") return "Administrativo";
  return window.localStorage.getItem(ROLE_STORAGE_KEY) === "Docente" ? "Docente" : "Administrativo";
}

function loadUserIdentity(role: UserRole) {
  if (role === "Administrativo") return { id: "admin-ana", name: "Ana Rodríguez", email: "administrativo@unicesmag.edu.co" };
  if (typeof window === "undefined") return { id: "docente-demo", name: "Docente de prueba", email: "docente@unicesmag.edu.co" };
  return {
    id: window.localStorage.getItem("cesmag-demo-user-id") || "docente-demo",
    name: window.localStorage.getItem("cesmag-demo-user-name") || "Docente de prueba",
    email: window.localStorage.getItem("cesmag-demo-user-email") || "docente@unicesmag.edu.co",
  };
}

function hydrateEvent(source: StoredEvent): SniesEvent {
  const activityName = source.activityName || source.name || "";
  const startDate = source.startDate || source.date || "";
  const row = copySniesRow(source, createEmptySniesRow({ name: activityName, startDate, department: source.program || source.department || "" }));
  if (!source.description && source.observations) row.description = source.observations;
  if (!source.activityName) row.activityName = activityName;
  if (!source.startDate) row.startDate = startDate;
  if (!source.endDate) row.endDate = source.endDate || startDate;
  if (!source.program) row.program = source.department || "";

  const now = new Date().toISOString();
  const status: EventStatus = source.status === "validated" || source.status === "changes_requested" ? source.status : "draft";
  const normalizedRow = normalizeOptionalFields(row);
  const actualSnapshot = source.actualSnapshot === null
    ? null
    : source.actualSnapshot
      ? normalizeOptionalFields(copySniesRow(source.actualSnapshot))
      : normalizedRow;
  const actualStatus: EventStatus | null = actualSnapshot === null
    ? null
    : source.actualStatus === "validated" || source.actualStatus === "changes_requested" || source.actualStatus === "draft"
      ? source.actualStatus
      : status;
  return {
    ...normalizedRow,
    id: source.id || makeId(),
    status,
    validationNote: status === "changes_requested" ? source.validationNote || "" : "",
    actualSnapshot,
    actualStatus,
    createdAt: source.createdAt || now,
    updatedAt: source.updatedAt || now,
    createdById: source.createdById || "legacy-owner",
    createdByName: source.createdByName || "Usuario anterior",
    createdByEmail: source.createdByEmail || "",
    createdByRole: source.createdByRole === "Administrativo" ? "Administrativo" : "Docente",
  };
}

function hydrateMember(source: StoredMember): SniesMember {
  const canAddEvents = Boolean(source.canAddEvents);
  return {
    id: source.id || source.email || makeId(),
    name: source.name || "Miembro sin nombre",
    email: source.email || "",
    role: source.role === "Administrativo" ? "Administrativo" : "Docente",
    canAddEvents,
    canEditEvents: canAddEvents && Boolean(source.canEditEvents),
  };
}

function hydrateChangeRequest(source: StoredChangeRequest): SniesChangeRequest {
  const now = new Date().toISOString();
  return {
    id: source.id || makeId(),
    eventId: source.eventId || "",
    requesterId: source.requesterId || "unknown-requester",
    requesterName: source.requesterName || "Solicitante",
    requesterEmail: source.requesterEmail || "",
    kind: source.kind === "data_change" ? "data_change" : "reopen",
    fieldKey: source.fieldKey,
    message: source.message || "",
    status: source.status === "approved" || source.status === "rejected" ? source.status : "pending",
    createdAt: source.createdAt || now,
    resolvedAt: source.resolvedAt,
  };
}

function hydrateSniesRecord(record: StoredSniesRecord): SniesRecord {
  const events = Array.isArray(record.events) && record.events.length
    ? record.events.map((event) => hydrateEvent(event))
    : [hydrateEvent(record)];
  const firstEvent = events[0];
  const now = new Date().toISOString();
  return {
    id: record.id || makeId(),
    code: record.code || `SNIES-${new Date().getFullYear()}-${String(Date.now()).slice(-4)}`,
    fileTitle: record.fileTitle || firstEvent.activityName || "SNIES sin título",
    year: record.year || firstEvent.year || String(new Date().getFullYear()),
    period: record.period || firstEvent.period || "I",
    createdAt: record.createdAt || now,
    updatedAt: record.updatedAt || firstEvent.updatedAt || now,
    localSaved: Boolean(record.localSaved),
    uploaded: Boolean(record.uploaded),
    events,
    members: Array.isArray(record.members) ? record.members.map(hydrateMember) : [],
    changeRequests: Array.isArray(record.changeRequests) ? record.changeRequests.map(hydrateChangeRequest) : [],
  };
}

function loadSnies(): SniesRecord[] {
  if (typeof window === "undefined") return [];
  try {
    const records = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "[]") as StoredSniesRecord[];
    return Array.isArray(records) ? records.map(hydrateSniesRecord) : [];
  } catch {
    return [];
  }
}

function safeFileName(value: string) {
  return value.trim().replace(/[\\/:*?"<>|]+/g, "-").replace(/\s+/g, " ") || "snies";
}

function formatDate(value: string) {
  if (!value) return "sin fecha";
  const parsed = new Date(`${value}T12:00:00`);
  return Number.isNaN(parsed.getTime())
    ? "sin fecha"
    : new Intl.DateTimeFormat("es-CO", { day: "numeric", month: "long", year: "numeric" }).format(parsed);
}

function formatFundingInput(value: string) {
  const digits = value.replace(/\D/g, "");
  return digits ? digits.replace(/\B(?=(\d{3})+(?!\d))/g, ".") : "";
}

function defaultPeriod() {
  return new Date().getMonth() < 6 ? "I" : "II";
}

function mapActivityModality(value: string | undefined) {
  const modality = value?.trim().toLowerCase() || "";
  if (modality.includes("virtual")) return "2. Virtual";
  if (modality.includes("híbr") || modality.includes("hibr") || modality.includes("dual")) return "3. Dual";
  if (modality.includes("presencial")) return "1. Presencial";
  return "";
}

function sniesPeriodRank(record: Pick<SniesRecord, "year" | "period">) {
  const year = Number.parseInt(record.year, 10);
  const normalizedYear = Number.isFinite(year) ? year : 0;
  return normalizedYear * 2 + (record.period === "II" ? 2 : 1);
}

function latestSniesRecord(records: SniesRecord[]) {
  return records.reduce<SniesRecord | null>((latest, record) => {
    if (!latest) return record;
    const rankDifference = sniesPeriodRank(record) - sniesPeriodRank(latest);
    if (rankDifference !== 0) return rankDifference > 0 ? record : latest;
    return record.updatedAt > latest.updatedAt ? record : latest;
  }, null);
}

function eventTime(value: string) {
  if (!value) return Number.MAX_SAFE_INTEGER;
  const timestamp = Date.parse(`${value}T12:00:00`);
  return Number.isFinite(timestamp) ? timestamp : Number.MAX_SAFE_INTEGER;
}

function statusLabel(status: EventStatus) {
  if (status === "validated") return "Validado";
  if (status === "changes_requested") return "Cambios solicitados";
  return "Pendiente de validación";
}

function canEditEvent(event: SniesEvent, isAdministrative: boolean, member: SniesMember | null) {
  if (isAdministrative) return true;
  if (event.status === "validated") return false;
  return Boolean(member?.canAddEvents && member.canEditEvents);
}

function displayValue(row: SniesRow | null, key: keyof SniesRow | "no", index: number) {
  if (key === "no") return String(index + 1);
  if (!row) return "—";
  const value = row[key];
  if (key !== "fundingValue" || !value) return value;
  if (value.includes(" → ")) return value.split(" → ").map((part) => part === "—" ? part : `$${part}`).join(" → ");
  return `$${value}`;
}

function rowsDiffer(actual: SniesRow | null, proposed: SniesRow, key: keyof SniesRow) {
  return !actual || actual[key] !== proposed[key];
}

export default function SniesPage() {
  const { showError, showSuccess, confirm: askConfirmation } = useFeedback();
  // Keep the first render identical on the server and in the browser. The
  // browser-only data is hydrated after mount from localStorage.
  const [records, setRecords] = useState<SniesRecord[]>([]);
  const [activityOptions, setActivityOptions] = useState<ActivityOption[]>(fallbackActivities);
  const [role, setRole] = useState<UserRole>("Administrativo");
  const [identity, setIdentity] = useState(() => loadUserIdentity("Administrativo"));
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [periodFilter, setPeriodFilter] = useState("Todos");
  const [dateFilter, setDateFilter] = useState("");
  const [eventSearch, setEventSearch] = useState("");
  const [eventStatusFilter, setEventStatusFilter] = useState("Todos");
  const [showForm, setShowForm] = useState(true);
  const [showPreview, setShowPreview] = useState(true);
  const [mode, setMode] = useState<PreviewMode>("propuesta");
  const [exportOpen, setExportOpen] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [activeStep, setActiveStep] = useState(0);
  const [createOpen, setCreateOpen] = useState(false);
  const [createMembersOpen, setCreateMembersOpen] = useState(false);
  const [createTitle, setCreateTitle] = useState("");
  const [createYear, setCreateYear] = useState("");
  const [createPeriod, setCreatePeriod] = useState("I");
  const [createActivityId, setCreateActivityId] = useState("");
  const [createError, setCreateError] = useState("");
  const [createMembersDraft, setCreateMembersDraft] = useState<CreateMemberOption[]>([]);
  const [eventActivityOpen, setEventActivityOpen] = useState(false);
  const [newEventActivityId, setNewEventActivityId] = useState("");
  const [eventSelectorOpen, setEventSelectorOpen] = useState(false);
  const [eventMode, setEventMode] = useState<EventMode>("idle");
  const [validationOpen, setValidationOpen] = useState(false);
  const [validationEventId, setValidationEventId] = useState<string | null>(null);
  const [validationNote, setValidationNote] = useState("");
  const [requestChangesOpen, setRequestChangesOpen] = useState(false);
  const [requestOpen, setRequestOpen] = useState(false);
  const [requestKind, setRequestKind] = useState<ChangeRequestKind>("reopen");
  const [requestField, setRequestField] = useState<keyof SniesRow>("description");
  const [requestMessage, setRequestMessage] = useState("");
  const [fileEditorOpen, setFileEditorOpen] = useState(false);
  const [fileEditorError, setFileEditorError] = useState("");
  const [fileTitleDraft, setFileTitleDraft] = useState("");
  const [fileYearDraft, setFileYearDraft] = useState("");
  const [filePeriodDraft, setFilePeriodDraft] = useState("I");
  const [fileMembersDraft, setFileMembersDraft] = useState<SniesMember[]>([]);
  const [memberNameDraft, setMemberNameDraft] = useState("");
  const [memberEmailDraft, setMemberEmailDraft] = useState("");
  const [memberRoleDraft, setMemberRoleDraft] = useState<UserRole>("Docente");
  const [memberCanAddDraft, setMemberCanAddDraft] = useState(true);
  const [memberCanEditDraft, setMemberCanEditDraft] = useState(true);
  const [previewFocus, setPreviewFocus] = useState<PreviewFocus>(null);
  const [history, setHistory] = useState<HistoryState>({ past: [], future: [] });
  const previewRef = useRef<HTMLDivElement>(null);

  const isAdministrative = role === "Administrativo";
  const selected = records.find((record) => record.id === selectedId) ?? null;
  const effectiveSelectedEventId = selected && selectedEventId && selected.events.some((event) => event.id === selectedEventId)
    ? selectedEventId
    : selected?.events[0]?.id ?? null;
  const currentEvent = selected?.events.find((event) => event.id === effectiveSelectedEventId) ?? null;
  const selectedCreateActivity = activityOptions.find((activity) => activity.id === createActivityId);
  const validationEvent = selected?.events.find((event) => event.id === validationEventId) ?? null;
  const pendingRequests = selected?.changeRequests.filter((request) => request.status === "pending") ?? [];
  const currentMember = selected?.members.find((member) => member.id === identity.id || (identity.email && member.email === identity.email)) ?? null;
  const canAddEvents = isAdministrative || Boolean(currentMember?.canAddEvents);
  const canEditCurrentEvent = currentEvent ? canEditEvent(currentEvent, isAdministrative, currentMember) : false;

  useEffect(() => {
    function hydrateFromStorage() {
      const nextRecords = loadSnies();
      const nextRole = loadRole();
      const params = new URLSearchParams(window.location.search);
      const requestedRecordId = params.get("record");
      const requestedEventId = params.get("event");
      const requestedRecord = requestedRecordId ? nextRecords.find((record) => record.id === requestedRecordId) : undefined;
      const initialRecord = requestedRecord ?? nextRecords[0];
      setRecords(nextRecords);
      setActivityOptions(loadActivityOptions());
      setRole(nextRole);
      setIdentity(loadUserIdentity(nextRole));
      setSelectedId(initialRecord?.id ?? null);
      setSelectedEventId(initialRecord?.events.some((event) => event.id === requestedEventId) ? requestedEventId : null);
      setHistory({ past: [], future: [] });
    }

    hydrateFromStorage();

    function handleRoleChange() {
      const nextRole = loadRole();
      setRole(nextRole);
      setIdentity(loadUserIdentity(nextRole));
    }
    window.addEventListener("cesmag-role-change", handleRoleChange);
    return () => window.removeEventListener("cesmag-role-change", handleRoleChange);
  }, []);

  useEffect(() => {
    if (!previewFocus || !showPreview || !previewRef.current) return;
    const cell = document.getElementById(`snies-preview-${previewFocus.eventId}-${previewFocus.key}`);
    const sheet = previewRef.current;
    if (!cell) return;

    cell.focus({ preventScroll: true });
    const cellRect = cell.getBoundingClientRect();
    const sheetRect = sheet.getBoundingClientRect();
    if (cellRect.left < sheetRect.left) sheet.scrollLeft -= sheetRect.left - cellRect.left + 16;
    if (cellRect.right > sheetRect.right) sheet.scrollLeft += cellRect.right - sheetRect.right + 16;
    if (cellRect.top < sheetRect.top) sheet.scrollTop -= sheetRect.top - cellRect.top + 16;
    if (cellRect.bottom > sheetRect.bottom) sheet.scrollTop += cellRect.bottom - sheetRect.bottom + 16;
  }, [previewFocus, showPreview]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return records.filter((record) => {
      const eventText = record.events.map((event) => `${event.activityName} ${event.program} ${event.leaderFirstNames} ${event.leaderLastNames}`).join(" ");
      const dateMatches = !dateFilter || record.events.some((event) => event.startDate === dateFilter);
      return (!query || `${record.fileTitle} ${record.code} ${record.period} ${eventText}`.toLowerCase().includes(query))
        && (periodFilter === "Todos" || record.period === periodFilter)
        && dateMatches;
    });
  }, [records, search, periodFilter, dateFilter]);

  const eventsForViewBase = selected ? (() => {
    const query = eventSearch.trim().toLowerCase();
    return [...selected.events]
      .filter((event) => {
        const eventText = `${event.activityName} ${event.program} ${event.leaderFirstNames} ${event.leaderLastNames} ${event.evidenceLink}`.toLowerCase();
        return (!query || eventText.includes(query)) && (eventStatusFilter === "Todos" || event.status === eventStatusFilter);
      })
      .sort((a, b) => eventTime(a.startDate) - eventTime(b.startDate) || a.createdAt.localeCompare(b.createdAt));
  })() : [];

  const previewRows: PreviewRow[] = eventsForViewBase.map((event) => ({
    event,
    actual: event.actualSnapshot,
    proposed: rowSnapshot(event),
  }));
  const actualPreviewRows = previewRows.filter((row) => row.actual !== null);
  const visiblePreviewRows = mode === "actual" ? actualPreviewRows : previewRows;
  const changedCellCount = previewRows.reduce((total, row) => total + SNIES_COLUMN_DEFINITIONS.reduce((count, column) => (
    column.key === "no" || !rowsDiffer(row.actual, row.proposed, column.key) ? count : count + 1
  ), 0), 0);
  const previewModeLabel = mode === "actual" ? "Versión actual" : mode === "propuesta" ? "Versión propuesta" : "Comparación de versiones";
  const previewModeDescription = mode === "actual"
    ? "Datos de la última versión registrada como actual."
    : mode === "propuesta"
      ? "Datos que se están preparando para enviar o validar."
      : `${changedCellCount} ${changedCellCount === 1 ? "campo cambiado" : "campos cambiados"} frente a la versión actual.`;

  const eventsForView: SniesEvent[] = visiblePreviewRows.map((row) => {
    if (mode === "actual") return { ...row.event, ...(row.actual || {}) };
    if (mode === "propuesta") return { ...row.event, ...row.proposed };

    const compared = { ...row.proposed };
    (Object.keys(compared) as Array<keyof SniesRow>).forEach((key) => {
      if (rowsDiffer(row.actual, row.proposed, key)) compared[key] = `${row.actual?.[key] || "—"} → ${row.proposed[key] || "—"}`;
    });
    return { ...row.event, ...compared };
  });

  function persist(next: SniesRecord[]) {
    const snapshot: HistorySnapshot = { records, selectedId, selectedEventId };
    setHistory((previous) => ({
      past: [...previous.past, snapshot].slice(-HISTORY_LIMIT),
      future: [],
    }));
    setRecords(next);
    if (typeof window !== "undefined") window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  }

  function undoChange() {
    if (!history.past.length) return;
    const previous = history.past[history.past.length - 1];
    const current: HistorySnapshot = { records, selectedId, selectedEventId };
    setHistory({ past: history.past.slice(0, -1), future: [current, ...history.future].slice(0, HISTORY_LIMIT) });
    setRecords(previous.records);
    setSelectedId(previous.selectedId);
    setSelectedEventId(previous.selectedEventId);
    setPreviewFocus(null);
    setEventMode("idle");
    setEventSelectorOpen(false);
    setEventActivityOpen(false);
    setValidationOpen(false);
    if (typeof window !== "undefined") window.localStorage.setItem(STORAGE_KEY, JSON.stringify(previous.records));
  }

  function redoChange() {
    if (!history.future.length) return;
    const next = history.future[0];
    const current: HistorySnapshot = { records, selectedId, selectedEventId };
    setHistory({ past: [...history.past, current].slice(-HISTORY_LIMIT), future: history.future.slice(1) });
    setRecords(next.records);
    setSelectedId(next.selectedId);
    setSelectedEventId(next.selectedEventId);
    setPreviewFocus(null);
    setEventMode("idle");
    setEventSelectorOpen(false);
    setEventActivityOpen(false);
    setValidationOpen(false);
    if (typeof window !== "undefined") window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next.records));
  }

  async function cancelAllChanges() {
    if (!selected) return;
    const newEventCount = selected.events.filter((event) => !event.actualSnapshot).length;
    const accepted = await askConfirmation({
      title: "¿Cancelar todos los cambios?",
      message: newEventCount
        ? `Se restaurará la última versión actual y se eliminará${newEventCount === 1 ? " la fila nueva" : "n las filas nuevas"} sin versión registrada. Esta acción también se puede revertir con la flecha de deshacer.`
        : "Se restaurará la última versión actual de todos los eventos. Esta acción también se puede revertir con la flecha de deshacer.",
      confirmLabel: "Cancelar todos los cambios",
      cancelLabel: "Conservar cambios",
    });
    if (!accepted) return;

    const now = new Date().toISOString();
    const restoredEvents = selected.events.reduce<SniesEvent[]>((events, event) => {
      if (!event.actualSnapshot) return events;
      events.push({
        ...event,
        ...event.actualSnapshot,
        status: event.actualStatus || "draft",
        validationNote: event.actualStatus === "changes_requested" ? event.validationNote : "",
        updatedAt: now,
      });
      return events;
    }, []);

    if (!restoredEvents.length && selected.events[0]) {
      const blankRow = createEmptySniesRow();
      blankRow.year = selected.events[0].year;
      blankRow.period = selected.events[0].period;
      restoredEvents.push({ ...selected.events[0], ...blankRow, status: "draft", validationNote: "", actualSnapshot: null, actualStatus: null, updatedAt: now });
    }

    const nextEventId = restoredEvents.some((event) => event.id === effectiveSelectedEventId)
      ? effectiveSelectedEventId
      : restoredEvents[0]?.id || null;
    const nextRecords = records.map((record) => record.id === selected.id
      ? { ...record, events: restoredEvents, localSaved: true, updatedAt: now }
      : record);
    persist(nextRecords);
    setSelectedEventId(nextEventId);
    setActiveStep(0);
    setPreviewFocus(null);
    setEventMode("idle");
    setEventSelectorOpen(false);
    setEventActivityOpen(false);
    setValidationOpen(false);
    showSuccess({ title: "Cambios cancelados", message: "El formulario volvió a la primera sección y los campos sin guardar quedaron limpios." });
  }

  function toggleFormVisibility() {
    if (showForm && !showPreview) {
      showError({ title: "Mantén visible la vista Excel", message: "Las opciones y la tabla Excel no pueden ocultarse al mismo tiempo." });
      return;
    }
    setShowForm((visible) => !visible);
  }

  function togglePreviewVisibility() {
    if (showPreview && !showForm) {
      showError({ title: "Mantén visibles las opciones", message: "La tabla Excel y las opciones no pueden ocultarse al mismo tiempo." });
      return;
    }
    setShowPreview((visible) => !visible);
  }

  function createEvent(activity?: ActivityOption, period = "I", year = String(new Date().getFullYear())): SniesEvent {
    const row = normalizeOptionalFields(createEmptySniesRow(activity ? { ...activity, product: activity.results, modality: mapActivityModality(activity.modality) } : undefined));
    row.year = year;
    row.period = period;
    const now = new Date().toISOString();
    return {
      ...row,
      id: makeId(),
      status: "draft",
      validationNote: "",
      actualSnapshot: null,
      actualStatus: null,
      createdAt: now,
      updatedAt: now,
      createdById: identity.id,
      createdByName: identity.name,
      createdByEmail: identity.email,
      createdByRole: role,
    };
  }

  function updateEventField(field: keyof SniesRow, value: string) {
    if (!selected || !currentEvent) return;
    if (!canEditCurrentEvent) {
      showError({ title: "Evento bloqueado", message: "Este evento ya fue validado o no fue creado por tu usuario. Envía una solicitud a un Administrativo para continuar." });
      return;
    }
    const now = new Date().toISOString();
    setPreviewFocus({ eventId: currentEvent.id, key: field });
    persist(records.map((record) => record.id !== selected.id ? record : {
      ...record,
      localSaved: true,
      updatedAt: now,
      events: record.events.map((event) => event.id !== currentEvent.id ? event : { ...event, [field]: value, status: "draft", updatedAt: now }),
    }));
  }

  function openCreateDialog() {
    const period = defaultPeriod();
    const year = String(new Date().getFullYear());
    const previousMembers = latestSniesRecord(records)?.members ?? [];
    const seenMembers = new Set<string>();
    const inheritedMembers = previousMembers
      .filter((member) => member.role === "Docente")
      .filter((member) => {
        const key = (member.email || member.id).toLowerCase();
        if (seenMembers.has(key)) return false;
        seenMembers.add(key);
        return true;
      })
      .map((member) => ({ ...member, included: true, canEditEvents: member.canAddEvents && member.canEditEvents }));
    if (!isAdministrative) {
      const currentTeacherKey = (identity.email || identity.id).toLowerCase();
      if (!seenMembers.has(currentTeacherKey)) {
        inheritedMembers.push({ id: identity.id, name: identity.name, email: identity.email, role: "Docente", canAddEvents: true, canEditEvents: true, included: true });
      }
    }
    setCreateTitle(isAdministrative ? "" : `SNIES ${year} - período ${period}`);
    setCreateYear(year);
    setCreatePeriod(period);
    setCreateActivityId("");
    setCreateError("");
    setCreateMembersDraft(inheritedMembers);
    setCreateOpen(false);
    setCreateMembersOpen(true);
  }

  function toggleCreateMember(memberId: string, included: boolean) {
    setCreateMembersDraft((members) => members.map((member) => member.id === memberId ? { ...member, included } : member));
  }

  function updateCreateMemberPermission(memberId: string, permission: "canAddEvents" | "canEditEvents", value: boolean) {
    setCreateMembersDraft((members) => members.map((member) => {
      if (member.id !== memberId) return member;
      if (permission === "canAddEvents") return { ...member, canAddEvents: value, canEditEvents: value && member.canEditEvents };
      return { ...member, canEditEvents: member.canAddEvents && value };
    }));
  }

  function createNew(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const year = createYear.trim();
    const title = isAdministrative ? createTitle.trim() : `SNIES ${year} - período ${createPeriod}`;
    const existing = records.find((record) => record.period === createPeriod && record.year === year);
    if (isAdministrative && !title) {
      const message = "El título del archivo es obligatorio para el rol Administrativo.";
      setCreateError(message);
      showError({ title: "Falta el título del archivo", message });
      return;
    }
    if (existing) {
      const message = `Ya existe un archivo SNIES para el período ${createPeriod} del año ${year}. Usa “Añadir evento” para agregar una nueva fila.`;
      setCreateError(message);
      setSelectedId(existing.id);
      showError({ title: "Archivo del período existente", message });
      return;
    }

    const firstEvent = createEvent(selectedCreateActivity, createPeriod, year);
    const now = new Date().toISOString();
    const members = createMembersDraft.filter((member) => member.included).map((member) => {
      const memberData = Object.fromEntries(Object.entries(member).filter(([key]) => key !== "included")) as SniesMember;
      return { ...memberData, canEditEvents: member.canAddEvents && member.canEditEvents };
    });
    const record: SniesRecord = { id: makeId(), code: `SNIES-${year}-${String(Date.now()).slice(-4)}`, fileTitle: title, year, period: createPeriod, createdAt: now, updatedAt: now, localSaved: true, uploaded: false, events: [firstEvent], members, changeRequests: [] };
    persist([record, ...records]);
    setSelectedId(record.id);
    setSelectedEventId(firstEvent.id);
    setActiveStep(0);
    setCreateOpen(false);
    setCreateMembersOpen(false);
    showSuccess({ title: "Archivo SNIES creado", message: `Archivo único del período ${createPeriod}. Puedes completar el primer evento o añadir más actividades.` });
  }

  function openAddEventDialog() {
    if (!selected) return;
    if (!canAddEvents) {
      showError({ title: "Permiso insuficiente", message: "No tienes permiso para añadir eventos a este archivo SNIES." });
      return;
    }
    if (eventMode === "add") {
      setEventMode("idle");
      setEventActivityOpen(false);
      return;
    }
    if (eventMode !== "idle") return;
    setEventMode("add");
    setEventSelectorOpen(false);
    setValidationOpen(false);
    setNewEventActivityId("");
    setEventActivityOpen(true);
  }

  function closeAddEventDialog() {
    setEventActivityOpen(false);
    setEventMode("idle");
  }

  function openEditEventMode() {
    if (!selected) return;
    if (eventMode === "edit") {
      setEventMode("idle");
      setEventSelectorOpen(false);
      return;
    }
    if (eventMode !== "idle") return;
    setEventMode("edit");
    setValidationOpen(false);
    setEventActivityOpen(false);
    setEventSelectorOpen(true);
  }

  function openValidationMode() {
    if (!selected || !isAdministrative) return;
    if (eventMode === "validate") {
      setEventMode("idle");
      setValidationOpen(false);
      return;
    }
    if (eventMode !== "idle") return;
    const eventId = currentEvent?.id || selected.events[0]?.id || null;
    setEventMode("validate");
    setEventSelectorOpen(false);
    setEventActivityOpen(false);
    setValidationEventId(eventId);
    setValidationNote(selected.events.find((event) => event.id === eventId)?.validationNote || "");
    setRequestChangesOpen(selected.events.find((event) => event.id === eventId)?.status === "changes_requested");
    setValidationOpen(true);
  }

  function addEvent(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected) return;
    if (!canAddEvents) {
      showError({ title: "Permiso insuficiente", message: "No tienes permiso para añadir eventos a este archivo SNIES." });
      return;
    }
    const activity = activityOptions.find((item) => item.id === newEventActivityId);
    const year = selected.events[0]?.year || String(new Date().getFullYear());
    const nextEvent = createEvent(activity, selected.period, year);
    const next = records.map((record) => record.id === selected.id ? { ...record, events: [...record.events, nextEvent], localSaved: true, updatedAt: new Date().toISOString() } : record);
    persist(next);
    setSelectedEventId(nextEvent.id);
    setEventSelectorOpen(false);
    setActiveStep(0);
    setEventActivityOpen(false);
    setEventMode("idle");
    showSuccess({ title: "Evento añadido", message: "Se creó una nueva fila y el formulario está listo para completarla." });
  }

  function saveCurrentEvent() {
    if (!selected || !currentEvent || !canEditCurrentEvent) return;
    const now = new Date().toISOString();
    persist(records.map((record) => record.id === selected.id ? { ...record, localSaved: true, updatedAt: now, events: record.events.map((event) => event.id === currentEvent.id ? { ...event, ...normalizeOptionalFields(event), updatedAt: now } : event) } : record));
  }

  function saveLocal() {
    saveCurrentEvent();
    setExportOpen(true);
  }

  function sendReview() {
    if (!selected) return;
    if (!canEditCurrentEvent && !isAdministrative) {
      showError({ title: "Evento validado", message: "Este evento está bloqueado para edición. Usa “Solicitar cambio” para pedir la intervención de un Administrativo." });
      return;
    }
    if (isAdministrative && !selected.fileTitle.trim()) {
      showError({ title: "Falta el título del archivo", message: "Escribe un título antes de confirmar los cambios del registro SNIES." });
      return;
    }
    const now = new Date().toISOString();
    const nextRecords = records.map((record) => record.id === selected.id
      ? {
        ...record,
        uploaded: isAdministrative,
        localSaved: true,
        updatedAt: now,
        events: record.events.map((event) => {
          if (event.id !== currentEvent?.id) return event;
          const normalizedEvent = { ...event, ...normalizeOptionalFields(event), updatedAt: now };
          return isAdministrative
            ? { ...normalizedEvent, actualSnapshot: rowSnapshot(normalizedEvent), actualStatus: normalizedEvent.status }
            : normalizedEvent;
        }),
      }
      : record);
    persist(nextRecords);
    showSuccess({ title: isAdministrative ? "Cambios confirmados" : "Evento guardado", message: isAdministrative ? "El archivo SNIES quedó marcado como confirmado en este navegador." : "El evento quedó guardado para revisión del personal Administrativo." });
  }

  function openFileEditor() {
    if (!selected || !isAdministrative) return;
    setFileTitleDraft(selected.fileTitle);
    setFileYearDraft(selected.year || selected.events[0]?.year || String(new Date().getFullYear()));
    setFilePeriodDraft(selected.period || "I");
    setFileMembersDraft(selected.members);
    setMemberNameDraft("");
    setMemberEmailDraft("");
    setMemberRoleDraft("Docente");
    setMemberCanAddDraft(true);
    setMemberCanEditDraft(true);
    setFileEditorError("");
    setEventMode("idle");
    setEventActivityOpen(false);
    setEventSelectorOpen(false);
    setValidationOpen(false);
    setFileEditorOpen(true);
  }

  function addMember() {
    const name = memberNameDraft.trim();
    const email = memberEmailDraft.trim().toLowerCase();
    if (!name || !email) {
      showError({ title: "Completa los datos del miembro", message: "El nombre y el correo son necesarios para añadir un miembro al archivo." });
      return;
    }
    if (fileMembersDraft.some((member) => member.email.toLowerCase() === email)) {
      showError({ title: "Miembro ya registrado", message: "Ese correo ya tiene permisos en este archivo SNIES." });
      return;
    }
    setFileMembersDraft((members) => [...members, { id: email, name, email, role: memberRoleDraft, canAddEvents: memberCanAddDraft, canEditEvents: memberCanAddDraft && memberCanEditDraft }]);
    setMemberNameDraft("");
    setMemberEmailDraft("");
  }

  function removeMember(memberId: string) {
    setFileMembersDraft((members) => members.filter((member) => member.id !== memberId));
  }

  function saveFileEditor(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected || !isAdministrative) return;
    const title = fileTitleDraft.trim();
    const year = fileYearDraft.trim();
    if (!title || !year || !filePeriodDraft) {
      const message = "Completa el título, año y período del archivo.";
      setFileEditorError(message);
      showError({ title: "Datos del archivo incompletos", message });
      return;
    }
    const duplicatePeriod = records.some((record) => record.id !== selected.id && record.period === filePeriodDraft && record.year === year);
    if (duplicatePeriod) {
      const message = `Ya existe otro archivo SNIES para el período ${filePeriodDraft} del año ${year}.`;
      setFileEditorError(message);
      showError({ title: "Período duplicado", message });
      return;
    }
    const now = new Date().toISOString();
    persist(records.map((record) => record.id === selected.id
      ? { ...record, fileTitle: title, year, period: filePeriodDraft, members: fileMembersDraft.map((member) => ({ ...member, canEditEvents: member.canAddEvents && member.canEditEvents })), updatedAt: now, localSaved: true, events: record.events.map((item) => ({ ...item, year, period: filePeriodDraft, updatedAt: now })) }
      : record));
    setFileEditorOpen(false);
    showSuccess({ title: "Archivo SNIES actualizado", message: "Se guardaron los datos semestrales y los permisos de sus miembros." });
  }

  function openRequestDialog() {
    if (!selected || !currentEvent || isAdministrative) return;
    if (currentEvent.status !== "validated") {
      showError({ title: "Solicitud no necesaria", message: "Este evento todavía no está validado y puede editarse desde el formulario." });
      return;
    }
    setRequestKind("reopen");
    setRequestField("description");
    setRequestMessage("");
    setRequestOpen(true);
  }

  async function submitChangeRequest(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected || !currentEvent || !requestMessage.trim()) {
      showError({ title: "Describe la solicitud", message: "Escribe qué necesitas cambiar o qué dato puntual debe revisar el Administrativo." });
      return;
    }
    const fieldLabel = SNIES_COLUMN_DEFINITIONS.find((column) => column.key === requestField)?.header;
    const accepted = await askConfirmation({
      title: "¿Enviar esta solicitud?",
      message: requestKind === "reopen" ? "El evento se enviará a un Administrativo para solicitar nuevamente su edición." : `Se solicitará revisar el campo ${fieldLabel || "seleccionado"}.`,
      confirmLabel: "Enviar solicitud",
      cancelLabel: "Seguir editando",
    });
    if (!accepted) return;
    const now = new Date().toISOString();
    const request: SniesChangeRequest = { id: makeId(), eventId: currentEvent.id, requesterId: identity.id, requesterName: identity.name, requesterEmail: identity.email, kind: requestKind, fieldKey: requestKind === "data_change" ? requestField : undefined, message: requestMessage.trim(), status: "pending", createdAt: now };
    persist(records.map((record) => record.id === selected.id ? { ...record, localSaved: true, updatedAt: now, changeRequests: [...record.changeRequests, request] } : record));
    setRequestOpen(false);
    setRequestMessage("");
    showSuccess({ title: "Solicitud enviada", message: "El personal Administrativo podrá revisarla desde la gestión del archivo SNIES." });
  }

  async function resolveChangeRequest(request: SniesChangeRequest, reopen: boolean) {
    if (!selected || !isAdministrative) return;
    const accepted = await askConfirmation({ title: reopen ? "¿Habilitar edición del evento?" : "¿Marcar solicitud como atendida?", message: reopen ? "El evento volverá a estado pendiente y podrá editarse antes de validarlo nuevamente." : "La solicitud quedará registrada como atendida.", confirmLabel: reopen ? "Habilitar edición" : "Marcar atendida", cancelLabel: "Cancelar" });
    if (!accepted) return;
    const now = new Date().toISOString();
    persist(records.map((record) => record.id === selected.id
      ? { ...record, localSaved: true, updatedAt: now, events: record.events.map((item) => item.id === request.eventId && reopen ? { ...item, status: "draft", validationNote: "", updatedAt: now } : item), changeRequests: record.changeRequests.map((item) => item.id === request.id ? { ...item, status: "approved", resolvedAt: now } : item) }
      : record));
    if (reopen) {
      setSelectedEventId(request.eventId);
      setEventMode("edit");
      setEventSelectorOpen(true);
      setFileEditorOpen(false);
    }
    showSuccess({ title: reopen ? "Edición habilitada" : "Solicitud atendida", message: reopen ? "El evento quedó pendiente de validación y su creador ya puede editarlo." : "La solicitud fue marcada como atendida." });
  }

  async function deleteRecord() {
    if (!selected) return;
    const accepted = await askConfirmation({ title: "¿Eliminar este archivo SNIES?", message: "Esta acción quitará todos sus eventos de este navegador y no se puede deshacer.", confirmLabel: "Eliminar archivo", cancelLabel: "Conservar" });
    if (!accepted) return;
    const next = records.filter((record) => record.id !== selected.id);
    persist(next);
    setSelectedId(next[0]?.id ?? null);
    showSuccess({ title: "Archivo eliminado", message: "El archivo SNIES fue retirado de la lista local." });
  }

  async function exportFile(format: "pdf" | "xlsx") {
    if (!selected) return;
    const filename = safeFileName(selected.fileTitle);
    const orderedEvents = selected.events.map((event) => ({ ...event, ...normalizeOptionalFields(event) })).sort((a, b) => eventTime(a.startDate) - eventTime(b.startDate) || a.createdAt.localeCompare(b.createdAt));

    if (format === "xlsx") {
      setExporting(true);
      try {
        const response = await fetch("/api/snies/export", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ fileTitle: selected.fileTitle, createdAt: selected.createdAt, rows: orderedEvents.map(normalizeOptionalFields) }) });
        if (!response.ok) throw new Error("No fue posible generar el archivo Excel.");
        const blob = await response.blob();
        const url = URL.createObjectURL(blob);
        const link = window.document.createElement("a");
        link.href = url;
        link.download = `${filename}.xlsx`;
        link.click();
        URL.revokeObjectURL(url);
        setExportOpen(false);
        showSuccess({ title: "Excel descargado", message: "El formato SNIES institucional ya está disponible en tus descargas." });
      } catch {
        showError({ title: "No se pudo generar el Excel", message: "La descarga no pudo completarse. Inténtalo nuevamente." });
      } finally {
        setExporting(false);
      }
      return;
    }

    try {
      const { jsPDF } = await import("jspdf");
      const pdf = new jsPDF({ orientation: "landscape" });
      pdf.setFontSize(15);
      pdf.text("CESMAG · REGISTRO SNIES", 18, 18);
      pdf.setFontSize(10);
      pdf.text(`Título: ${selected.fileTitle}`, 18, 27);
      pdf.text(`Código: ${selected.code} · Período: ${selected.period} · Eventos: ${orderedEvents.length}`, 18, 34);
      let y = 45;
      orderedEvents.forEach((event, index) => {
        if (y > 180) {
          pdf.addPage();
          y = 18;
        }
        pdf.setFontSize(11);
        pdf.text(`${index + 1}. ${event.activityName || "Evento sin nombre"}`, 18, y);
        pdf.setFontSize(9);
        const lines = pdf.splitTextToSize([`Programa: ${event.program || "-"} · Inicio: ${event.startDate || "-"} · Estado: ${statusLabel(event.status)}`, `Objetivo: ${event.objective || "-"}`, `Descripción: ${event.description || "-"}`, `Evidencias: ${event.evidenceLink || "-"}`].join("\n"), 255);
        pdf.text(lines, 18, y + 7, { maxWidth: 255 });
        y += Math.max(30, lines.length * 4 + 12);
      });
      pdf.save(`${filename}.pdf`);
      setExportOpen(false);
      showSuccess({ title: "PDF descargado", message: "El resumen de eventos SNIES se generó correctamente." });
    } catch {
      showError({ title: "No se pudo descargar el PDF", message: "Ocurrió un problema al preparar el archivo. Inténtalo nuevamente." });
    }
  }

  function missingFields(event: SniesEvent, sectionIndex: number) {
    return sniesSections[sectionIndex].fields.filter((field) => field.required && !event[field.key].trim()).map((field) => field.label);
  }

  function validateEventData(event: SniesEvent, notify = true) {
    for (let index = 0; index < sniesSections.length; index += 1) {
      const missing = missingFields(event, index);
      if (missing.length) {
        setSelectedEventId(event.id);
        setActiveStep(index);
        if (notify) showError({ title: "Completa los campos obligatorios", message: `En “${sniesSections[index].title}” falta: ${missing.slice(0, 3).join(", ")}${missing.length > 3 ? " y otros campos." : "."}` });
        return false;
      }
    }
    if (event.startDate && event.endDate && event.endDate < event.startDate) {
      setSelectedEventId(event.id);
      setActiveStep(4);
      if (notify) showError({ title: "Revisa las fechas", message: "La fecha final no puede ser anterior a la fecha de inicio." });
      return false;
    }
    return true;
  }

  function goToStep(target: number) {
    if (!currentEvent || target <= activeStep) {
      setActiveStep(target);
      return;
    }
    for (let index = activeStep; index < target; index += 1) {
      if (missingFields(currentEvent, index).length) {
        validateEventData(currentEvent);
        return;
      }
    }
    setActiveStep(target);
  }

  function advanceStep() {
    if (!currentEvent) return;
    if (!canEditCurrentEvent) {
      showError({ title: "Evento bloqueado", message: "Este evento no puede editarse mientras esté validado. Envía una solicitud a un Administrativo." });
      return;
    }
    if (activeStep < sniesSections.length - 1) {
      if (missingFields(currentEvent, activeStep).length) {
        validateEventData(currentEvent);
        return;
      }
      setActiveStep((step) => step + 1);
      return;
    }
    if (!validateEventData(currentEvent, true)) return;
    saveCurrentEvent();
    setNewEventActivityId("");
    setEventMode("add");
    setEventSelectorOpen(false);
    setValidationOpen(false);
    setEventActivityOpen(true);
  }

  function editValidationEvent() {
    if (!validationEvent) return;
    setSelectedEventId(validationEvent.id);
    setEventMode("edit");
    setEventSelectorOpen(true);
    setActiveStep(0);
    setValidationOpen(false);
  }

  function markValidation(status: EventStatus) {
    if (!selected || !validationEvent) return;
    if (status === "validated" && !validateEventData(validationEvent, true)) return;
    if (status === "changes_requested" && !validationNote.trim()) {
      showError({ title: "Describe los cambios requeridos", message: "Escribe una observación para que el docente sepa qué debe corregir." });
      return;
    }
    const now = new Date().toISOString();
    persist(records.map((record) => record.id === selected.id ? { ...record, updatedAt: now, localSaved: true, events: record.events.map((event) => event.id === validationEvent.id ? { ...event, status, validationNote: status === "validated" ? "" : validationNote.trim(), actualSnapshot: status === "validated" ? rowSnapshot(event) : event.actualSnapshot, actualStatus: status === "validated" ? "validated" : event.actualStatus, updatedAt: now } : event) } : record));
    showSuccess({ title: status === "validated" ? "Evento validado" : "Cambios solicitados", message: status === "validated" ? "El evento quedó habilitado para el archivo SNIES." : "El evento fue devuelto al docente con la observación registrada." });
    setRequestChangesOpen(false);
    if (status === "validated") setValidationNote("");
  }

  function renderField(field: FormField): ReactNode {
    if (!currentEvent) return null;
    const value = currentEvent[field.key] || "";
    const inputId = `snies-${currentEvent.id}-${field.key}`;
    const limit = field.maxLength ?? (field.kind === "text" || field.kind === "url" ? 500 : undefined);
    const label = <label htmlFor={inputId}>{field.label}{field.required && <span className="required-mark"> *</span>}</label>;
    const onChange = (nextValue: string) => updateEventField(field.key, field.key === "fundingValue" ? formatFundingInput(nextValue) : nextValue);
    const requiredProps = field.required ? { required: true, "aria-required": true } : {};
    const editProps = { disabled: !canEditCurrentEvent, "aria-disabled": !canEditCurrentEvent };
    let control: ReactNode;

    if (field.kind === "select") {
      const options = field.optionsKey ? getSniesSelectOptions(field.optionsKey) : [];
      control = <select id={inputId} value={value} onChange={(event) => onChange(event.target.value)} {...requiredProps} {...editProps}><option value="">Selecciona una opción</option>{options.map((option) => <option key={option} value={option}>{option}</option>)}</select>;
    } else if (field.kind === "date") {
      control = <input id={inputId} type="date" value={value} onChange={(event) => onChange(event.target.value)} {...requiredProps} {...editProps} />;
    } else if (field.kind === "number") {
      control = <input id={inputId} type="number" min="0" step="1" inputMode="numeric" value={value} onChange={(event) => onChange(event.target.value)} placeholder={field.placeholder} {...requiredProps} {...editProps} />;
    } else if (field.kind === "currency") {
      control = <div className="currency-input"><span aria-hidden="true">$</span><input id={inputId} type="text" inputMode="numeric" value={value} onChange={(event) => onChange(event.target.value)} placeholder={field.placeholder} {...requiredProps} {...editProps} /></div>;
    } else if (field.multiline) {
      control = <textarea id={inputId} value={value} onChange={(event) => onChange(event.target.value)} placeholder={field.placeholder} maxLength={limit} {...requiredProps} {...editProps} />;
    } else {
      control = <input id={inputId} type={field.kind === "url" ? "url" : "text"} value={value} onChange={(event) => onChange(event.target.value)} placeholder={field.placeholder} maxLength={limit} {...requiredProps} {...editProps} />;
    }

    return <div className={`field ${field.full ? "full" : ""}`} key={field.key}>{label}{control}{field.kind === "select" && <small className="field-hint">Selecciona una opción de la lista.</small>}{limit && <small className="field-counter">{value.length}/{limit} caracteres</small>}</div>;
  }

  function renderCreateMembersDialog(): ReactNode {
    if (!createMembersOpen) return null;
    const includedMemberCount = createMembersDraft.filter((member) => member.included).length;

    return <div className="dialog-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setCreateMembersOpen(false); }}><section className="system-dialog snies-create-dialog snies-create-member-dialog" role="dialog" aria-modal="true" aria-labelledby="create-snies-title-new"><button className="dialog-close" type="button" aria-label="Cerrar" onClick={() => setCreateMembersOpen(false)}><X size={18} /></button><div className="dialog-icon"><FileSpreadsheet size={21} /></div><h2 id="create-snies-title-new">Crear archivo SNIES</h2><p>Elige el año y el período. Los docentes del último SNIES aparecen seleccionados para conservar su acceso al nuevo archivo.</p><form onSubmit={createNew}>{isAdministrative && <div className="field"><label htmlFor="snies-file-title-new">Título del archivo <span className="required-mark">*</span></label><input id="snies-file-title-new" value={createTitle} onChange={(event) => { setCreateTitle(event.target.value); setCreateError(""); }} placeholder="Ej. SNIES servicios de extensión 2026" maxLength={150} required autoFocus /></div>}<div className="modal-form-grid"><div className="field"><label htmlFor="snies-year-new">Año <span className="required-mark">*</span></label><select id="snies-year-new" value={createYear} onChange={(event) => { setCreateYear(event.target.value); setCreateError(""); }} required>{getSniesSelectOptions("year").map((year) => <option key={year} value={year}>{year}</option>)}</select></div><div className="field"><label htmlFor="snies-period-new">Período <span className="required-mark">*</span></label><select id="snies-period-new" value={createPeriod} onChange={(event) => { setCreatePeriod(event.target.value); setCreateError(""); }} required><option value="I">I · Primera mitad del año</option><option value="II">II · Segunda mitad del año</option></select></div></div><div className="field"><label htmlFor="snies-activity-new">Actividad de referencia <span className="optional-label-inline">opcional</span></label><select id="snies-activity-new" value={createActivityId} onChange={(event) => setCreateActivityId(event.target.value)}><option value="">Crear evento en blanco</option>{activityOptions.map((activity) => <option key={activity.id} value={activity.id}>{activity.name} · {activity.department}</option>)}</select><small className="field-hint">La actividad solo prellena el primer evento; no define el año ni el período.</small></div><div className="form-section-label">Docentes incluidos · {includedMemberCount}/{createMembersDraft.length}</div><p className="snies-create-members-hint">Todo docente incluido puede consultar los datos del SNIES. Para redactar o editar eventos debe tener habilitada la opción correspondiente; sin permiso para añadir eventos no podrá redactar información.</p>{createMembersDraft.length > 0 ? <div className="snies-create-members-list">{createMembersDraft.map((member) => <div className={`snies-create-member-card ${member.included ? "" : "is-excluded"}`} key={member.id}><label className="snies-create-member-include"><input type="checkbox" checked={member.included} onChange={(event) => toggleCreateMember(member.id, event.target.checked)} /><span><strong>{member.name}</strong><small>{member.email || "Sin correo"} · {member.included ? "Puede consultar el archivo" : "No incluido en este archivo"}</small></span></label><div className="snies-create-member-permissions"><label className="permission-check"><input type="checkbox" checked={member.included && member.canAddEvents} disabled={!member.included} onChange={(event) => updateCreateMemberPermission(member.id, "canAddEvents", event.target.checked)} /> Puede añadir eventos</label><label className="permission-check"><input type="checkbox" checked={member.included && member.canEditEvents} disabled={!member.included || !member.canAddEvents} onChange={(event) => updateCreateMemberPermission(member.id, "canEditEvents", event.target.checked)} /> Puede redactar y editar eventos</label></div></div>)}</div> : <div className="snies-empty-note">No hay docentes registrados en el último SNIES. Puedes crear el archivo y añadir docentes después desde “Editar Archivo SNIES”.</div>}{createError && <small className="field-error create-error">{createError}</small>}<div className="dialog-actions"><button className="secondary" type="button" onClick={() => setCreateMembersOpen(false)}>Cancelar</button><button className="primary" type="submit">Crear archivo SNIES</button></div></form></section></div>;
  }

  return (
    <div className="content">
      {renderCreateMembersDialog()}
      <div className="page-header"><div><div className="eyebrow">Archivo único por período · Rol actual: {role}</div><h1>Formato SNIES</h1></div><button className="primary" type="button" onClick={openCreateDialog}><FilePlus2 size={16} /> Crear nuevo archivo SNIES</button></div>
      <section className="card document-manager"><div className="document-toolbar"><input className="document-search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Buscar por título, actividad, código o dependencia" /><select value={periodFilter} onChange={(event) => setPeriodFilter(event.target.value)} aria-label="Filtrar por período"><option>Todos</option><option>I</option><option>II</option></select><input type="date" value={dateFilter} onChange={(event) => setDateFilter(event.target.value)} aria-label="Filtrar por fecha de inicio" /></div>{filtered.length === 0 ? <div className="document-empty">No hay registros SNIES que coincidan con los filtros.</div> : <div className="document-list">{filtered.map((record) => <button className={`document-row ${record.id === selectedId ? "active" : ""}`} key={record.id} type="button" onClick={() => { setSelectedId(record.id); setSelectedEventId(null); setEventMode("idle"); setEventSelectorOpen(false); setValidationOpen(false); setEventActivityOpen(false); }}><div><strong>{record.fileTitle}</strong><span>{record.events.length} evento(s) · {record.code} · Período {record.period || "sin definir"}</span></div><div className="document-statuses"><span className={record.localSaved ? "saved" : ""}>{record.localSaved ? "Versión guardada" : "Sin versión local"}</span><span className={record.events.every((event) => event.status === "validated") ? "uploaded" : ""}>{record.events.filter((event) => event.status === "validated").length}/{record.events.length} validados</span></div></button>)}</div>}</section>

      {selected && <>
        <div className="page-header document-actions"><div><div className="eyebrow">Archivo: {selected.fileTitle} · {selected.events.length} evento(s)</div><h2>{selected.code}</h2></div><div className="top-actions"><button className="secondary" type="button" onClick={saveLocal}><Save size={16} /> Guardar y descargar</button><button className="secondary preview-toggle" type="button" onClick={toggleFormVisibility} disabled={showForm && !showPreview} aria-pressed={showForm} title={showForm ? "Ocultar opciones y datos" : "Mostrar opciones y datos"}>{showForm ? <EyeOff size={16} /> : <Eye size={16} />} {showForm ? "Ocultar opciones" : "Mostrar opciones"}</button><button className="secondary preview-toggle" type="button" onClick={togglePreviewVisibility} disabled={showPreview && !showForm} aria-pressed={showPreview} title={showPreview ? "Ocultar tabla Excel" : "Mostrar tabla Excel"}>{showPreview ? <EyeOff size={16} /> : <Eye size={16} />} {showPreview ? "Ocultar Excel" : "Mostrar Excel"}</button><button className="secondary danger" type="button" onClick={deleteRecord}><Trash2 size={16} /> Eliminar</button><button className="primary" type="button" onClick={sendReview}><Send size={16} /> {isAdministrative ? "Confirmar cambios" : "Enviar a validación"}</button></div></div>
        {showPreview && <div className={`snies-preview-mode-panel mode-${mode}`} role="status" aria-live="polite"><div><strong>{previewModeLabel}</strong><span>{previewModeDescription}</span></div><small>{mode === "actual" ? `${actualPreviewRows.length} fila(s) con versión actual` : `${visiblePreviewRows.length} fila(s) visibles`}</small></div>}
        {showPreview && <div className="snies-preview-actions"><div className="snies-history-actions"><button className="secondary snies-history-button" type="button" onClick={undoChange} disabled={!history.past.length} aria-label="Deshacer último cambio" title="Deshacer último cambio"><Undo2 size={15} /> Deshacer</button><button className="secondary snies-history-button" type="button" onClick={redoChange} disabled={!history.future.length} aria-label="Rehacer cambio" title="Rehacer cambio"><Redo2 size={15} /> Rehacer</button></div><button className="secondary danger snies-cancel-button" type="button" onClick={() => void cancelAllChanges()}><RotateCcw size={15} /> Cancelar todos los cambios</button></div>}
        <div className={`workbench ${showForm ? "" : "form-hidden"} ${showPreview ? "" : "preview-hidden"}`}>
          {showForm && <section className="card form-panel snies-form-panel">
            {isAdministrative && <div className="snies-info-note"><Settings2 size={16} /> El título, año, período y miembros autorizados se gestionan desde “Editar Archivo SNIES”.</div>}
            {!isAdministrative && <div className="snies-info-note"><ShieldCheck size={16} /> El título del archivo es administrado por el personal Administrativo. Puedes añadir y completar eventos.</div>}
            <div className="snies-event-toolbar"><div><div className="form-section-label">Eventos del archivo</div><small className="field-hint">Añade una fila por actividad y selecciona un evento para editarlo.</small></div><div className="top-actions"><button className={`secondary ${eventMode === "add" ? "mode-active" : ""}`} type="button" onClick={openAddEventDialog} disabled={eventMode !== "idle" && eventMode !== "add"}><Plus size={15} /> Añadir evento</button><button className={`secondary ${eventMode === "edit" ? "mode-active" : ""}`} type="button" onClick={openEditEventMode} disabled={eventMode !== "idle" && eventMode !== "edit"}><Pencil size={15} /> Editar Evento de SNIES</button>{isAdministrative && <><button className="secondary" type="button" onClick={openFileEditor} disabled={eventMode !== "idle"}><Settings2 size={15} /> Editar Archivo SNIES</button><button className={`secondary ${eventMode === "validate" ? "mode-active" : ""}`} type="button" onClick={openValidationMode} disabled={eventMode !== "idle" && eventMode !== "validate"}><ShieldCheck size={15} /> Validar Evento</button></>}</div></div>
            {eventSelectorOpen && <div className="field full snies-event-selector"><label htmlFor="snies-event-selector">Evento seleccionado</label><select id="snies-event-selector" value={effectiveSelectedEventId || ""} onChange={(event) => { setSelectedEventId(event.target.value); setActiveStep(0); }}><option value="">Selecciona un evento</option>{selected.events.map((event, index) => <option key={event.id} value={event.id}>{index + 1}. {event.activityName || "Evento sin nombre"} · {formatDate(event.startDate)} · {statusLabel(event.status)}</option>)}</select></div>}
            {currentEvent && <div className="snies-event-status"><span className={`status event-status-${currentEvent.status}`}>{statusLabel(currentEvent.status)}</span>{currentEvent.validationNote && <span>{currentEvent.validationNote}</span>}{!isAdministrative && currentEvent.status === "validated" && <button className="secondary request-change-button" type="button" onClick={openRequestDialog}><Send size={14} /> Solicitar cambio</button>}</div>}
            {validationOpen && isAdministrative && <div className="snies-validation-panel"><div><strong><ShieldCheck size={16} /> Validación de eventos</strong><p>Valida el evento para incorporarlo al archivo. La observación solo aparece al solicitar cambios.</p></div><div className="field"><label htmlFor="snies-validation-event">Evento a revisar</label><select id="snies-validation-event" value={validationEventId || ""} onChange={(event) => { const nextEvent = selected.events.find((item) => item.id === event.target.value); setValidationEventId(event.target.value); setValidationNote(nextEvent?.validationNote || ""); setRequestChangesOpen(nextEvent?.status === "changes_requested"); }}>{selected.events.map((event, index) => <option key={event.id} value={event.id}>{index + 1}. {event.activityName || "Evento sin nombre"} · {statusLabel(event.status)}</option>)}</select></div>{requestChangesOpen && <div className="field"><label htmlFor="snies-validation-note">Observación para el docente</label><textarea id="snies-validation-note" value={validationNote} onChange={(event) => setValidationNote(event.target.value)} maxLength={500} placeholder="Indica los cambios requeridos." /><small className="field-counter">{validationNote.length}/500 caracteres</small></div>}<div className="snies-validation-actions"><button className="secondary" type="button" onClick={editValidationEvent}><Pencil size={15} /> Editar seleccionado</button><button className="secondary" type="button" onClick={() => requestChangesOpen ? markValidation("changes_requested") : setRequestChangesOpen(true)}>{requestChangesOpen ? "Confirmar solicitud" : "Solicitar cambios"}</button><button className="primary" type="button" onClick={() => markValidation("validated")}><CheckCircle2 size={15} /> Validar evento</button></div></div>}
            {currentEvent && <><div className="steps snies-steps">{sniesSections.map((section, index) => <button className={`step ${index === activeStep ? "active" : ""}`} key={section.title} type="button" onClick={() => goToStep(index)}>{index + 1}. {section.title}</button>)}</div><div className="snies-section-heading"><div className="form-section-label">{sniesSections[activeStep].title}</div><p>{sniesSections[activeStep].description} Los campos marcados con * son obligatorios.</p></div><div className="field-grid">{sniesSections[activeStep].fields.map(renderField)}</div><div className="snies-step-actions"><button className="secondary" type="button" onClick={() => setActiveStep((step) => Math.max(0, step - 1))} disabled={activeStep === 0}>Anterior</button><span>Sección {activeStep + 1} de {sniesSections.length}</span><button className="primary" type="button" onClick={advanceStep}>{activeStep === sniesSections.length - 1 ? "Agregar Otro Evento" : "Siguiente"}</button></div></>}
          </section>}

          {showPreview && <section className="preview"><div className="preview-toolbar"><div><strong>Vista previa · Excel SNIES</strong><span className="table-subtitle">Eventos ordenados por fecha de inicio, del más antiguo al más reciente. Los filtros no modifican los datos.</span></div><div className="top-actions"><button className={`step ${mode === "actual" ? "active" : ""}`} type="button" onClick={() => setMode("actual")}>Actual</button><button className={`step ${mode === "propuesta" ? "active" : ""}`} type="button" onClick={() => setMode("propuesta")}>Propuesta</button><button className={`step ${mode === "comparar" ? "active" : ""}`} type="button" onClick={() => setMode("comparar")}>Comparar</button><button className="secondary" type="button" onClick={() => setExportOpen(true)}><Download size={15} /> Descargar</button></div></div><div className="snies-preview-filters"><input value={eventSearch} onChange={(event) => setEventSearch(event.target.value)} placeholder="Filtrar eventos por actividad, programa o líder" aria-label="Filtrar eventos" /><select value={eventStatusFilter} onChange={(event) => setEventStatusFilter(event.target.value)} aria-label="Filtrar eventos por estado"><option value="Todos">Todos los estados</option><option value="draft">Pendientes</option><option value="validated">Validados</option><option value="changes_requested">Cambios solicitados</option></select></div><div className="sheet snies-sheet" ref={previewRef}><table><thead><tr>{SNIES_COLUMN_DEFINITIONS.map((column) => <th key={column.key}>{column.header}</th>)}</tr></thead><tbody>{eventsForView.length ? eventsForView.map((event, index) => <tr key={event.id}>{SNIES_COLUMN_DEFINITIONS.map((column) => <td id={`snies-preview-${event.id}-${column.key}`} tabIndex={-1} className={`${column.key === "no" ? "changed" : ""} ${previewFocus?.eventId === event.id && previewFocus.key === column.key ? "focused" : ""}`} key={column.key}>{displayValue(event, column.key, index)}</td>)}</tr>) : <tr><td className="snies-preview-empty" colSpan={SNIES_COLUMN_DEFINITIONS.length}>No hay eventos que coincidan con los filtros.</td></tr>}</tbody></table></div></section>}
        </div>
      </>}

      {createOpen && <div className="dialog-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setCreateOpen(false); }}><section className="system-dialog create-file-dialog snies-create-dialog" role="dialog" aria-modal="true" aria-labelledby="create-snies-title"><button className="dialog-close" type="button" aria-label="Cerrar" onClick={() => setCreateOpen(false)}><X size={18} /></button><div className="dialog-icon"><FileSpreadsheet size={21} /></div><h2 id="create-snies-title">Crear archivo SNIES</h2><p>El archivo se crea una sola vez por semestre. Selecciona el período; puedes usar una actividad como referencia para prellenar el primer evento.</p><form onSubmit={createNew}>{isAdministrative && <div className="field"><label htmlFor="snies-file-title-create">Título del archivo <span className="required-mark">*</span></label><input id="snies-file-title-create" value={createTitle} onChange={(event) => { setCreateTitle(event.target.value); setCreateError(""); }} placeholder="Ej. SNIES servicios de extensión 2026" maxLength={150} required autoFocus /></div>}<div className="field"><label htmlFor="snies-period-create">Período <span className="required-mark">*</span></label><select id="snies-period-create" value={createPeriod} onChange={(event) => { setCreatePeriod(event.target.value); setCreateError(""); }} required><option value="I">I</option><option value="II">II</option></select></div><div className="field"><label htmlFor="snies-activity">Actividad de referencia <span className="optional-label-inline">opcional</span></label><select id="snies-activity" value={createActivityId} onChange={(event) => setCreateActivityId(event.target.value)}><option value="">Crear Evento en blanco</option>{activityOptions.map((activity) => <option key={activity.id} value={activity.id}>{activity.name} · {activity.department}</option>)}</select><small className="field-hint">Las actividades solo ayudan a llenar los eventos; no determinan el período ni crean archivos adicionales.</small></div>{createError && <small className="field-error create-error">{createError}</small>}<div className="dialog-actions"><button className="secondary" type="button" onClick={() => setCreateOpen(false)}>Cancelar</button><button className="primary" type="submit">Crear archivo SNIES</button></div></form></section></div>}
      {eventActivityOpen && selected && <div className="dialog-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) closeAddEventDialog(); }}><section className="system-dialog create-file-dialog" role="dialog" aria-modal="true" aria-labelledby="add-snies-event-title"><button className="dialog-close" type="button" aria-label="Cerrar" onClick={closeAddEventDialog}><X size={18} /></button><div className="dialog-icon"><Plus size={21} /></div><h2 id="add-snies-event-title">Añadir evento</h2><p>El nuevo evento se agregará como una fila al archivo del período {selected.period}.</p><form onSubmit={addEvent}><div className="field"><label htmlFor="snies-new-event-activity">Actividad de referencia <span className="optional-label-inline">opcional</span></label><select id="snies-new-event-activity" value={newEventActivityId} onChange={(event) => setNewEventActivityId(event.target.value)}><option value="">Crear Evento en blanco</option>{activityOptions.map((activity) => <option key={activity.id} value={activity.id}>{activity.name} · {activity.department}</option>)}</select><small className="field-hint">Puedes seleccionar una actividad para prellenar nombre, dependencia y fecha de inicio.</small></div><div className="dialog-actions"><button className="secondary" type="button" onClick={closeAddEventDialog}>Cancelar</button><button className="primary" type="submit">Añadir fila y continuar</button></div></form></section></div>}
      {fileEditorOpen && selected && isAdministrative && <div className="dialog-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setFileEditorOpen(false); }}><section className="system-dialog snies-file-editor-dialog" role="dialog" aria-modal="true" aria-labelledby="edit-snies-file-title"><button className="dialog-close" type="button" aria-label="Cerrar" onClick={() => setFileEditorOpen(false)}><X size={18} /></button><div className="dialog-icon"><Settings2 size={21} /></div><h2 id="edit-snies-file-title">Editar Archivo SNIES</h2><p>Administra los datos semestrales y los miembros que pueden añadir o editar eventos.</p><form onSubmit={saveFileEditor}><div className="modal-form-grid"><div className="field full"><label htmlFor="snies-file-title-draft">Título del archivo <span className="required-mark">*</span></label><input id="snies-file-title-draft" value={fileTitleDraft} onChange={(event) => setFileTitleDraft(event.target.value)} maxLength={150} required /></div><div className="field"><label htmlFor="snies-file-year-draft">Año del archivo <span className="required-mark">*</span></label><select id="snies-file-year-draft" value={fileYearDraft} onChange={(event) => setFileYearDraft(event.target.value)} required>{getSniesSelectOptions("year").map((year) => <option key={year} value={year}>{year}</option>)}</select></div><div className="field"><label htmlFor="snies-file-period-draft">Período del archivo <span className="required-mark">*</span></label><select id="snies-file-period-draft" value={filePeriodDraft} onChange={(event) => setFilePeriodDraft(event.target.value)} required><option value="I">I</option><option value="II">II</option></select></div></div><div className="form-section-label">Miembros autorizados</div><div className="snies-member-add"><div className="field"><label htmlFor="snies-member-name">Nombre</label><input id="snies-member-name" value={memberNameDraft} onChange={(event) => setMemberNameDraft(event.target.value)} placeholder="Nombre completo" /></div><div className="field"><label htmlFor="snies-member-email">Correo</label><input id="snies-member-email" type="email" value={memberEmailDraft} onChange={(event) => setMemberEmailDraft(event.target.value)} placeholder="correo@unicesmag.edu.co" /></div><div className="field"><label htmlFor="snies-member-role">Rol</label><select id="snies-member-role" value={memberRoleDraft} onChange={(event) => setMemberRoleDraft(event.target.value as UserRole)}><option value="Docente">Docente</option><option value="Administrativo">Administrativo</option></select></div><label className="permission-check"><input type="checkbox" checked={memberCanAddDraft} onChange={(event) => setMemberCanAddDraft(event.target.checked)} /> Puede añadir eventos</label><label className="permission-check"><input type="checkbox" checked={memberCanEditDraft} onChange={(event) => setMemberCanEditDraft(event.target.checked)} /> Puede editar sus eventos</label><button className="secondary" type="button" onClick={addMember}><UserPlus size={15} /> Añadir miembro</button></div>{fileMembersDraft.length > 0 ? <div className="snies-member-list">{fileMembersDraft.map((member) => <div className="snies-member-row" key={member.id}><div><strong>{member.name}</strong><span>{member.email} · {member.role}</span></div><div className="member-permissions"><small>{member.canAddEvents ? "Añadir" : "Sin añadir"}</small><small>{member.canEditEvents ? "Editar" : "Sin editar"}</small><button className="icon-button" type="button" aria-label={`Quitar a ${member.name}`} title={`Quitar a ${member.name}`} onClick={() => removeMember(member.id)}><X size={15} /></button></div></div>)}</div> : <div className="snies-empty-note">Aún no hay miembros adicionales. El rol Administrativo conserva el control total del archivo.</div>}{pendingRequests.length > 0 && <><div className="form-section-label">Solicitudes pendientes</div><div className="snies-request-list">{pendingRequests.map((request) => <div className="snies-request-row" key={request.id}><div><strong>{request.requesterName} · {request.kind === "reopen" ? "Solicita habilitar edición" : "Solicita cambio puntual"}</strong><span>{request.message}</span>{request.fieldKey && <small>Campo: {SNIES_COLUMN_DEFINITIONS.find((column) => column.key === request.fieldKey)?.header || request.fieldKey}</small>}</div><div className="snies-request-actions"><button className="secondary" type="button" onClick={() => void resolveChangeRequest(request, true)}>Habilitar y editar</button><button className="secondary" type="button" onClick={() => void resolveChangeRequest(request, false)}>Marcar atendida</button></div></div>)}</div></>}{fileEditorError && <small className="field-error create-error">{fileEditorError}</small>}<div className="dialog-actions"><button className="secondary" type="button" onClick={() => setFileEditorOpen(false)}>Cancelar</button><button className="primary" type="submit">Guardar cambios del archivo</button></div></form></section></div>}
      {requestOpen && selected && currentEvent && <div className="dialog-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setRequestOpen(false); }}><section className="system-dialog snies-request-dialog" role="dialog" aria-modal="true" aria-labelledby="snies-request-title"><button className="dialog-close" type="button" aria-label="Cerrar" onClick={() => setRequestOpen(false)}><X size={18} /></button><div className="dialog-icon"><Send size={21} /></div><h2 id="snies-request-title">Solicitar cambio de evento</h2><p>El evento está validado. Describe qué necesitas para que un Administrativo lo revise. La solicitud no modifica el evento hasta ser atendida.</p><form onSubmit={submitChangeRequest}><div className="field"><label htmlFor="snies-request-kind">Tipo de solicitud</label><select id="snies-request-kind" value={requestKind} onChange={(event) => setRequestKind(event.target.value as ChangeRequestKind)}><option value="reopen">Habilitar nuevamente la edición</option><option value="data_change">Solicitar cambio puntual de un dato</option></select></div>{requestKind === "data_change" && <div className="field"><label htmlFor="snies-request-field">Dato que requiere cambio</label><select id="snies-request-field" value={requestField} onChange={(event) => setRequestField(event.target.value as keyof SniesRow)}>{SNIES_COLUMN_DEFINITIONS.filter((column) => column.key !== "no").map((column) => <option key={column.key} value={column.key}>{column.header}</option>)}</select></div>}<div className="field"><label htmlFor="snies-request-message">Solicitud <span className="required-mark">*</span></label><textarea id="snies-request-message" value={requestMessage} onChange={(event) => setRequestMessage(event.target.value)} maxLength={500} placeholder="Explica el cambio requerido o el dato puntual que debe revisarse." required /><small className="field-counter">{requestMessage.length}/500 caracteres</small></div><div className="dialog-actions"><button className="secondary" type="button" onClick={() => setRequestOpen(false)}>Cancelar</button><button className="primary" type="submit"><Send size={15} /> Revisar y enviar solicitud</button></div></form></section></div>}
      {exportOpen && <div className="dialog-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget && !exporting) setExportOpen(false); }}><section className="system-dialog export-dialog" role="dialog" aria-modal="true" aria-labelledby="export-snies-title"><button className="dialog-close" type="button" aria-label="Cerrar" onClick={() => !exporting && setExportOpen(false)}><X size={18} /></button><h2 id="export-snies-title">Descargar formato SNIES</h2><p>El Excel incluye el banner institucional, los títulos en la fila 6 y una fila por cada evento. También puedes descargar un resumen en PDF.</p><div className="export-options"><button className="primary" type="button" onClick={() => void exportFile("xlsx")} disabled={exporting}><FileSpreadsheet size={16} /> {exporting ? "Generando Excel..." : "Archivo Excel SNIES"}</button><button className="secondary" type="button" onClick={() => void exportFile("pdf")} disabled={exporting}>Documento PDF</button></div></section></div>}
    </div>
  );
}
