"use client";

import { useEffect, useMemo, useState } from "react";
import { CalendarDays, MapPin, Plus, Search, X } from "lucide-react";
import { useFeedback } from "@/components/feedback/FeedbackProvider";
import { getSniesSelectOptions } from "@/lib/snies-schema";

type ActivityRecord = {
  id: string;
  code: string;
  name: string;
  responsible: string;
  startDate: string;
  endDate: string;
  department: string;
  type: string;
  status: string;
  description: string;
  objective: string;
  time: string;
  place: string;
  modality: string;
  program: string;
  results: string;
  observations: string;
  createdAt: string;
  ownerId?: string;
  ownerEmail?: string;
  ownerName?: string;
  createdById?: string;
  createdByEmail?: string;
  createdByName?: string;
};

type ActivityForm = Omit<ActivityRecord, "id" | "code" | "status" | "createdAt" | "ownerId" | "ownerEmail" | "ownerName" | "createdById" | "createdByEmail" | "createdByName">;

const STORAGE_KEY = "cesmag-local-activities";
const sniesDepartmentOptions = getSniesSelectOptions("program");
const sniesProgramOptions = sniesDepartmentOptions;
const sniesModalityOptions = getSniesSelectOptions("modality");
const seedActivities: ActivityRecord[] = [
  { id: "activity-1", code: "ACT-2026-001", name: "Jornada de capacitación docente", responsible: "Ana Rodríguez", startDate: "2026-11-18", endDate: "2026-11-18", department: "Vicerrectoría académica", type: "Capacitación", status: "Aprobado", description: "", objective: "Fortalecer las competencias docentes.", time: "08:00", place: "Auditorio San Francisco", modality: "Presencial", program: "", results: "", observations: "", createdAt: "2026-06-15T09:00:00.000Z" },
  { id: "activity-2", code: "ACT-2026-002", name: "Encuentro de investigación", responsible: "Carlos Méndez", startDate: "2026-11-21", endDate: "2026-11-21", department: "Investigación", type: "Investigación", status: "En revisión", description: "", objective: "Compartir resultados de investigación institucional.", time: "14:00", place: "Sala de juntas", modality: "Híbrida", program: "", results: "", observations: "", createdAt: "2026-10-18T09:00:00.000Z" },
  { id: "activity-3", code: "ACT-2026-003", name: "Feria de ciencias", responsible: "Laura Pérez", startDate: "2026-11-25", endDate: "2026-11-25", department: "Ciencias básicas", type: "Extensión", status: "Borrador", description: "", objective: "Acercar la ciencia a la comunidad universitaria.", time: "09:00", place: "Plaza institucional", modality: "Presencial", program: "", results: "", observations: "", createdAt: "2026-02-12T09:00:00.000Z" },
];

const emptyForm: ActivityForm = {
  name: "",
  responsible: "Ana Rodríguez",
  startDate: "",
  endDate: "",
  department: "",
  type: "Capacitación",
  description: "",
  objective: "",
  time: "",
  place: "",
  modality: "1. Presencial",
  program: "",
  results: "",
  observations: "",
};

function loadCurrentUser() {
  if (typeof window === "undefined") {
    return { id: "admin-ana", name: "Ana Rodríguez", email: "administrativo@unicesmag.edu.co" };
  }

  const isTeacher = window.localStorage.getItem("cesmag-demo-role") === "Docente";
  return isTeacher
    ? {
      id: window.localStorage.getItem("cesmag-demo-user-id") || "docente-demo",
      name: window.localStorage.getItem("cesmag-demo-user-name") || "Docente de prueba",
      email: window.localStorage.getItem("cesmag-demo-user-email") || "docente@unicesmag.edu.co",
    }
    : { id: "admin-ana", name: "Ana Rodríguez", email: "administrativo@unicesmag.edu.co" };
}

function loadCurrentUserName() {
  return loadCurrentUser().name;
}

function loadActivities(): ActivityRecord[] {
  if (typeof window === "undefined") return seedActivities;
  try {
    const stored = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "null") as ActivityRecord[] | null;
    return stored?.length ? stored : seedActivities;
  } catch {
    return seedActivities;
  }
}

function formatActivityDate(date: string) {
  return new Intl.DateTimeFormat("es-CO", { day: "2-digit", month: "short", year: "numeric" }).format(new Date(`${date}T12:00:00`));
}

export default function ActivitiesPage() {
  const { showError, showSuccess } = useFeedback();
  // Read browser storage after mount so the server and client render the same
  // initial markup and do not trigger a hydration mismatch.
  const [records, setRecords] = useState<ActivityRecord[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("Todas");
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState<ActivityForm>(emptyForm);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [currentUserName, setCurrentUserName] = useState("Ana Rodríguez");

  useEffect(() => {
    function hydrateFromStorage() {
      setRecords(loadActivities());
      setCurrentUserName(loadCurrentUserName());
    }

    hydrateFromStorage();
    window.addEventListener("cesmag-role-change", hydrateFromStorage);
    return () => window.removeEventListener("cesmag-role-change", hydrateFromStorage);
  }, []);

  const filtered = useMemo(() => records.filter((record) =>
    (!search || `${record.name} ${record.code} ${record.responsible} ${record.department}`.toLowerCase().includes(search.toLowerCase())) &&
    (statusFilter === "Todas" || record.status === statusFilter)
  ), [records, search, statusFilter]);

  function updateForm(field: keyof ActivityForm, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: "", form: "" }));
  }

  function openCreate() {
    setForm({ ...emptyForm, responsible: currentUserName });
    setErrors({});
    setShowCreate(true);
  }

  function persist(next: ActivityRecord[]) {
    setRecords(next);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  }

  function createActivity(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const requiredFields: Array<keyof ActivityForm> = ["name", "startDate", "department", "objective", "modality"];
    const nextErrors: Record<string, string> = {};
    requiredFields.forEach((field) => { if (!form[field].trim()) nextErrors[field] = "Este campo es obligatorio."; });
    if (form.startDate && form.endDate && form.endDate < form.startDate) nextErrors.endDate = "Debe ser igual o posterior a la fecha de inicio.";
    if (Object.keys(nextErrors).length) {
      setErrors(nextErrors);
      showError({ title: "Revisa los datos de la actividad", message: Object.values(nextErrors).join(" ") });
      return;
    }

    const currentUser = loadCurrentUser();
    const activity: ActivityRecord = {
      ...form,
      responsible: form.responsible.trim() || currentUser.name,
      id: crypto.randomUUID(),
      code: `ACT-${new Date().getFullYear()}-${String(Date.now()).slice(-4)}`,
      status: "Borrador",
      createdAt: new Date().toISOString(),
      ownerId: currentUser.id,
      ownerEmail: currentUser.email,
      ownerName: currentUser.name,
      createdById: currentUser.id,
      createdByEmail: currentUser.email,
      createdByName: currentUser.name,
    };
    persist([activity, ...records]);
    setShowCreate(false);
    setForm(emptyForm);
    showSuccess({ title: "Actividad creada", message: "La actividad quedó registrada como borrador." });
  }

  return (
    <div className="content">
      <div className="page-header">
        <div><div className="eyebrow">Gestión institucional</div><h1>Actividades</h1><p className="page-description">Registra la planeación de cada actividad y guarda un borrador listo para completar después.</p></div>
        <button className="primary" type="button" onClick={openCreate}><Plus size={17} /> Crear actividad</button>
      </div>

      <section className="card panel">
        <div className="top-actions activity-toolbar">
          <div className="search"><Search size={16} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Buscar actividad" /></div>
          <select aria-label="Filtrar estado" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option>Todas</option><option>Borrador</option><option>En revisión</option><option>Aprobado</option></select>
        </div>
        <div className="table-scroll"><table className="table"><thead><tr><th>Actividad</th><th>Responsable</th><th>Fecha</th><th>Dependencia</th><th>Estado</th></tr></thead><tbody>
          {filtered.map((record) => <tr key={record.id}><td><strong>{record.name}</strong><small className="table-subtitle">{record.code}</small></td><td>{record.responsible}</td><td>{formatActivityDate(record.startDate)}</td><td>{record.department}</td><td><span className={`status ${record.status === "Borrador" ? "pending" : record.status === "En revisión" ? "review" : ""}`}>{record.status}</span></td></tr>)}
          {!filtered.length && <tr><td colSpan={5}><div className="document-empty">No hay actividades que coincidan con la búsqueda.</div></td></tr>}
        </tbody></table></div>
      </section>

      {showCreate && <div className="dialog-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowCreate(false); }}>
        <section className="system-dialog activity-dialog" role="dialog" aria-modal="true" aria-labelledby="create-activity-title">
          <button className="dialog-close" type="button" aria-label="Cerrar" onClick={() => setShowCreate(false)}><X size={18} /></button>
          <div className="dialog-icon"><CalendarDays size={21} /></div>
          <h2 id="create-activity-title">Crear actividad</h2>
          <p>Guarda la planeación como borrador usando la misma nomenclatura de SNIES. Completa el producto y las evidencias cuando la actividad ya se haya realizado.</p>
          <form onSubmit={createActivity} noValidate>
            <div className="activity-draft-note"><strong>Datos compatibles con SNIES</strong><span>Nombre de la actividad, programa académico / dependencia, objetivo, descripción, producto, fechas y modalidad se pueden reutilizar al crear el evento.</span></div>
            <div className="form-section-label">Información base de la actividad</div>
            <div className="modal-form-grid">
              <div className="field full"><label htmlFor="activity-name">NOMBRE DE LA ACTIVIDAD A DESARROLLAR <span>*</span></label><input id="activity-name" value={form.name} onChange={(event) => updateForm("name", event.target.value)} aria-invalid={Boolean(errors.name)} autoFocus />{errors.name && <small className="field-error">{errors.name}</small>}</div>
              <div className="field"><label htmlFor="activity-type">Tipo de actividad <span className="optional-label-inline">clasificación interna</span></label><select id="activity-type" value={form.type} onChange={(event) => updateForm("type", event.target.value)}><option>Capacitación</option><option>Investigación</option><option>Extensión</option><option>Administrativa</option></select></div>
              <div className="field"><label htmlFor="activity-department">Dependencia <span>*</span></label><select id="activity-department" value={form.department} onChange={(event) => updateForm("department", event.target.value)} aria-invalid={Boolean(errors.department)}><option value="">Selecciona una dependencia del catálogo SNIES</option>{sniesDepartmentOptions.map((option) => <option key={option} value={option}>{option}</option>)}</select><small className="field-hint">Opciones tomadas de “NOMBRE DEL PROGRAMA ACADÉMICO /DEPENDENCIA” en SNIES.</small>{errors.department && <small className="field-error">{errors.department}</small>}</div>
              <div className="field"><label htmlFor="activity-start">FECHA DE INICIO D/M/A <span>*</span></label><input id="activity-start" type="date" value={form.startDate} onChange={(event) => updateForm("startDate", event.target.value)} aria-invalid={Boolean(errors.startDate)} />{errors.startDate && <small className="field-error">{errors.startDate}</small>}</div>
              <div className="field"><label htmlFor="activity-end">FECHA FINAL D/M/A <span className="optional-label-inline">opcional en la planeación</span></label><input id="activity-end" type="date" value={form.endDate} onChange={(event) => updateForm("endDate", event.target.value)} aria-invalid={Boolean(errors.endDate)} />{errors.endDate && <small className="field-error">{errors.endDate}</small>}</div>
              <div className="field full"><label htmlFor="activity-objective">OBJETIVO <span>*</span></label><textarea id="activity-objective" value={form.objective} onChange={(event) => updateForm("objective", event.target.value)} placeholder="¿Qué se busca lograr?" aria-invalid={Boolean(errors.objective)} />{errors.objective && <small className="field-error">{errors.objective}</small>}</div>
              <div className="field"><label htmlFor="activity-modality">MODALIDAD <span>*</span></label><select id="activity-modality" value={form.modality} onChange={(event) => updateForm("modality", event.target.value)} aria-invalid={Boolean(errors.modality)}>{sniesModalityOptions.map((option) => <option key={option} value={option}>{option}</option>)}</select>{errors.modality && <small className="field-error">{errors.modality}</small>}</div>
            </div>
            <div className="form-section-label optional-label">Información SNIES y planeación para completar después</div>
            <div className="modal-form-grid">
              <div className="field full"><label htmlFor="activity-description">DESCRIPCIÓN</label><textarea id="activity-description" value={form.description} onChange={(event) => updateForm("description", event.target.value)} placeholder="Describe el desarrollo previsto de la actividad." /></div>
              <div className="field"><label htmlFor="activity-time">Hora</label><input id="activity-time" type="time" value={form.time} onChange={(event) => updateForm("time", event.target.value)} /></div>
              <div className="field"><label htmlFor="activity-place">Lugar</label><div className="input-with-icon"><MapPin size={15} /><input id="activity-place" value={form.place} onChange={(event) => updateForm("place", event.target.value)} placeholder="Lugar o enlace" /></div></div>
              <div className="field"><label htmlFor="activity-program">Programa / proyecto <span className="optional-label-inline">catálogo SNIES</span></label><select id="activity-program" value={form.program} onChange={(event) => updateForm("program", event.target.value)}><option value="">Sin definir</option>{sniesProgramOptions.map((option) => <option key={option} value={option}>{option}</option>)}</select></div>
              <div className="field full"><label htmlFor="activity-results">PRODUCTO / RESULTADO ESPERADO</label><textarea id="activity-results" value={form.results} onChange={(event) => updateForm("results", event.target.value)} placeholder="Producto o resultado verificable que se espera obtener." /></div>
              <div className="field full"><label htmlFor="activity-observations">Observaciones</label><textarea id="activity-observations" value={form.observations} onChange={(event) => updateForm("observations", event.target.value)} /></div>
            </div>
            <div className="dialog-actions"><button className="secondary" type="button" onClick={() => setShowCreate(false)}>Cancelar</button><button className="primary" type="submit">Guardar como borrador</button></div>
          </form>
        </section>
      </div>}
    </div>
  );
}
