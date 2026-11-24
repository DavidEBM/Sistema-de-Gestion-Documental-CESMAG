export type SniesRow = {
  year: string;
  period: string;
  program: string;
  activityName: string;
  objective: string;
  description: string;
  product: string;
  researchLine: string;
  socialInteractionLine: string;
  academicIntegrationLine: string;
  socialProgramsLine: string;
  extensionLine: string;
  volunteeringLine: string;
  socialTransformationLine: string;
  alliedOrganization: string;
  hasAgreement: string;
  identificationType: string;
  leaderId: string;
  leaderFirstNames: string;
  leaderLastNames: string;
  leaderPhone: string;
  leaderEmail: string;
  leaderRole: string;
  startDate: string;
  endDate: string;
  totalHours: string;
  workAreaId: string;
  nationalEntityId: string;
  nationalSourceId: string;
  fundingValue: string;
  entitySectorId: string;
  populationConditionId: string;
  populationGroupId: string;
  participantsEarlyChildhood: string;
  participantsChildren: string;
  participantsYouth: string;
  participantsAdults: string;
  participantsOlderAdults: string;
  studentsParticipants: string;
  graduatesParticipants: string;
  teachersParticipants: string;
  administratorsParticipants: string;
  externalParticipants: string;
  modality: string;
  evidenceLink: string;
};

export type SniesColumnKey = keyof SniesRow | "no";
export type SniesFieldKind = "text" | "select" | "date" | "number" | "currency" | "url";
export type SniesSelectKey = keyof typeof SNIES_SELECT_OPTIONS | "year";

export type SniesColumnDefinition = {
  key: SniesColumnKey;
  header: string;
  kind: SniesFieldKind;
  optionsKey?: SniesSelectKey;
  ageRange?: boolean;
  width: number;
};

export const SNIES_COLUMN_DEFINITIONS: readonly SniesColumnDefinition[] = [
  { key: "no", header: "No.", kind: "number", width: 8 },
  { key: "year", header: "AÑO", kind: "select", optionsKey: "year", width: 10 },
  { key: "period", header: "PERÍODO", kind: "select", optionsKey: "period", width: 10 },
  { key: "program", header: "NOMBRE DEL PROGRAMA ACADÉMICO /DEPENDENCIA", kind: "select", optionsKey: "program", width: 32 },
  { key: "activityName", header: "NOMBRE DE LA ACTIVIDAD A DESARROLLAR", kind: "text", width: 34 },
  { key: "objective", header: "OBJETIVO", kind: "text", width: 32 },
  { key: "description", header: "DESCRIPCIÓN", kind: "text", width: 36 },
  { key: "product", header: "PRODUCTO", kind: "text", width: 28 },
  { key: "researchLine", header: "LÍNEA DE INVESTIGACIÓN", kind: "text", width: 28 },
  { key: "socialInteractionLine", header: "LINEA VINCULACIÓN E INTERACCIÓN SOCIAL Y COMUNITARIA", kind: "select", optionsKey: "socialInteractionLine", width: 28 },
  { key: "academicIntegrationLine", header: "LINEA DE INTEGRACIÓN ACADÉMICA", kind: "select", optionsKey: "academicIntegrationLine", width: 28 },
  { key: "socialProgramsLine", header: "LINEA DESARROLLO DE PROGRAMAS Y PROYECTOSSOCIALES", kind: "select", optionsKey: "socialProgramsLine", width: 30 },
  { key: "extensionLine", header: "LINEA DE EXTENSIÓN", kind: "select", optionsKey: "extensionLine", width: 24 },
  { key: "volunteeringLine", header: "LÍNEA DE VOLUNTARIADO", kind: "select", optionsKey: "volunteeringLine", width: 24 },
  { key: "socialTransformationLine", header: "LINEA DE TRANSFORMACIÓN SOCIAL", kind: "select", optionsKey: "socialTransformationLine", width: 28 },
  { key: "alliedOrganization", header: "NOMBRE DE LA ORGANIZACIÓN /ENTIDAD ALIADA", kind: "text", width: 30 },
  { key: "hasAgreement", header: "¿TIENE CONVENIO?", kind: "select", optionsKey: "hasAgreement", width: 16 },
  { key: "identificationType", header: "TIPO DE IDENTIFICACIÓN", kind: "select", optionsKey: "identificationType", width: 28 },
  { key: "leaderId", header: "NÚMERO DE IDENTIFICACIÓN LÍDER", kind: "text", width: 22 },
  { key: "leaderFirstNames", header: "NOMBRE LÍDER", kind: "text", width: 22 },
  { key: "leaderLastNames", header: "APELLIDO LÍDER", kind: "text", width: 22 },
  { key: "leaderPhone", header: "TELEFONO LÍDER", kind: "text", width: 16 },
  { key: "leaderEmail", header: "EMAIL LÍDER", kind: "text", width: 28 },
  { key: "leaderRole", header: "ROL LIDER", kind: "select", optionsKey: "leaderRole", width: 18 },
  { key: "startDate", header: "FECHA DE INICIO D/M/A", kind: "date", width: 18 },
  { key: "endDate", header: "FECHA FINAL D/M/A", kind: "date", width: 18 },
  { key: "totalHours", header: "NÚMERO DE HORAS TOTALES DE TRABAJO", kind: "number", width: 20 },
  { key: "workAreaId", header: "ID AREA TRABAJO", kind: "select", optionsKey: "workAreaId", width: 34 },
  { key: "nationalEntityId", header: "ID ENTIDAD NACIONAL", kind: "select", optionsKey: "nationalEntityId", width: 36 },
  { key: "nationalSourceId", header: "ID FUENTE NACIONAL", kind: "select", optionsKey: "nationalSourceId", width: 34 },
  { key: "fundingValue", header: "VALOR FINANCIACION", kind: "currency", width: 20 },
  { key: "entitySectorId", header: "ID SECTOR ENTIDAD", kind: "select", optionsKey: "entitySectorId", width: 34 },
  { key: "populationConditionId", header: "ID POBLACION POR CONDICION", kind: "select", optionsKey: "populationConditionId", width: 44 },
  { key: "populationGroupId", header: "ID POBLACION POR GRUPO", kind: "select", optionsKey: "populationGroupId", width: 28 },
  { key: "participantsEarlyChildhood", header: "CANTIDAD PARTICIPANTES Primera infancia (0-5 años)", kind: "number", ageRange: true, width: 24 },
  { key: "participantsChildren", header: "CANTIDAD PARTICIPANTES Niñez (6-11 años)", kind: "number", ageRange: true, width: 24 },
  { key: "participantsYouth", header: "CANTIDAD PARTICIPANTES Jóvenes (12-26 años)", kind: "number", ageRange: true, width: 24 },
  { key: "participantsAdults", header: "CANTIDAD PARTICIPANTES Adultos (26-60 años)", kind: "number", ageRange: true, width: 24 },
  { key: "participantsOlderAdults", header: "CANTIDAD PARTICIPANTES Adultos mayores (mayor 60 años)", kind: "number", ageRange: true, width: 26 },
  { key: "studentsParticipants", header: "NÚMERO DE ESTUDIANTES PARTICIPANTES UNICESMAG", kind: "number", width: 24 },
  { key: "graduatesParticipants", header: "NÚMERO DE EGRESADOS PARTICIPANTES UNICESMAG", kind: "number", width: 24 },
  { key: "teachersParticipants", header: "NÚMERO DE DOCENTES PARTICIPANTES UNICESMAG", kind: "number", width: 24 },
  { key: "administratorsParticipants", header: "NÚMERO DE ADMINISTRATIVOS PARTICIPANTES UNICESMAG", kind: "number", width: 26 },
  { key: "externalParticipants", header: "NÚMERO DE EXTERNOS PARTICIPANTES", kind: "number", width: 22 },
  { key: "modality", header: "MODALIDAD", kind: "select", optionsKey: "modality", width: 18 },
  { key: "evidenceLink", header: "LINK DE EVIDENCIAS", kind: "url", width: 34 },
] as const;

export const SNIES_SELECT_OPTIONS = {
  period: ["I", "II"],
  program: [
    "Licenciatura en Educación Física",
    "Licenciatura en Educación Infantil",
    "Arquitectura",
    "Diseño Gráfico",
    "Administración de Empresas",
    "Contaduría Pública",
    "Tecnología en Marketing Digital",
    "Fisioterapia",
    "Derecho",
    "Psicología",
    "Ingeniería Electrónica",
    "Ingeniería de Sistemas",
    "Ingenería Financiera",
    "Ingeniería Industrial",
    "Departamento de Humanidades",
    "Proyección Social y Extensión",
    "Otro",
  ],
  socialInteractionLine: [
    "1. Diálogos con el territorio",
    "2. Actividades a corto plazo",
    "3. Procesos de interacción Territorial",
    "4. Articulación estratégica",
    "5. Otro",
  ],
  academicIntegrationLine: [
    "1. Currículo en contexto",
    "2. Modalidades de grado",
    "3. Investigación",
    "4. Prácticas con sentido social",
    "5. Todas las anteriores",
    "6. Otro",
  ],
  socialProgramsLine: [
    "1. Potenciando líderes",
    "2. Minga Universitaria",
    "3. Trueque",
    "4. Awana",
    "5. Diálogos de territorio",
    "6. Programa Territorio Tangua",
    "7. Fundación Suyusama",
    "8. Programa de formación Chaski",
    "9. Programa",
    "10. Otro",
  ],
  extensionLine: [
    "1. Diplomados",
    "2. Cursos",
    "3. Seminarios",
    "4. Talleres",
    "5. Congresos",
    "6. Foros",
    "7. Debates",
    "8. Otro",
  ],
  volunteeringLine: [
    "1. Programa Voluntariado",
    "2. Apoyo Misionero",
    "3. Campañas sociales",
    "4. Red de voluntarios",
    "5. Brigadas sociales",
    "6. Liderazgo Juvenil",
    "7. Otro",
  ],
  socialTransformationLine: [
    "1. Asesorías",
    "2. Consultorías",
    "3. Emprendimoento social",
    "4. Procesos de innovación social",
    "5. Gestión de la relación con graduados",
    "6. Gestión cultural del patrimonio",
    "7. Otro",
  ],
  hasAgreement: ["Sí", "No"],
  identificationType: [
    "1. Cédula de ciudadanía",
    "2. Docuemnto de Identidad Extranjera",
    "3. Cédula de Extranjería",
    "4. Tarjeta de Identidad",
    "5. Pasaporte",
    "6. Certificado cabildo",
  ],
  leaderRole: [
    "1. Docente",
    "2. Administrativo",
    "3. Estudiante",
    "4. Contratista",
    "5. Otro",
  ],
  workAreaId: [
    "1. Educación",
    "2. Salud",
    "3. Habitat",
    "4. Movilidad y Espacio publico",
    "5 Desarrollo Productivo y Generación de Ingresos en Microempresas",
    "6 Desarrollo Productivo y Generación de Ingresos en Pequeñas Empresas",
    "7 Desarrollo Productivo y Generación de Ingresos en Medianas Empresas",
    "8 Desarrollo Productivo y Generación de Ingresos en Famiempresas",
    "9 Desarrollo Productivo y Generación de Ingresos en Otro tipo de Empresas",
    "10 Medio Ambiente y Recursos Naturales",
    "11. TIC",
    "12. Desarrollo Agrícola",
    "13. Desarrollo Tecnológico industrial",
    "14. Desarrollo social e inclusión",
    "15. Gestión pública y privada",
    "16. Otra",
  ],
  nationalEntityId: [
    "1 Consejería Presidencial para la Equidad de la Mujer",
    "2 Defensoría del Pueblo",
    "3 ICBF - Instituto Colombiano de Bienestar Familiar",
    "4 SENA - Servicio Nacional de Aprendizaje",
    "5 Superintendencia de Notariado y Registro Publico",
    "6 Universidad Nacional de Colombia",
    "7 Unidad Ejecutiva de Servicios Públicos",
    "8 Superintendencia de Subsidio Familiar",
    "9 ACCI - Agencia Colombiana de Cooperación internacional",
    "10 Colombia Jóven",
    "11 Colciencias",
    "12 Ministerio del Interior y Justicia",
    "13 Ministerio de Relaciones Exteriores",
    "14 Ministerio de Hacienda y Crédito Público",
    "15 Ministerio de Defensa Nacional",
    "16 Ministerio de Agricultura y Desarrollo rural",
    "17 Ministerio de Protección Social",
    "18 Ministerio de Minas y Energía",
    "19 Ministerio de Comercio, Industria y Turismo",
    "20 Ministerio de Educación Nacional",
    "21 Ministerio de Ambiente, Vivienda y Desarrollo Territorial",
    "22 Ministerio de Comunicaciones",
    "23 Ministerio de Transporte",
    "24 Ministerio de Cultura",
    "25 Otra",
  ],
  nationalSourceId: [
    "1 Recursos IES",
    "2 Recursos públicos nacionales",
    "3 Recursos públicos departamentales",
    "4 Recursos públicos municipales o distritales",
    "5 Recursos Privados",
    "6 Recursos de Organizaciones sin ánimo de lucro",
    "7 Otras Entidades",
    "8 Recursos propios personales",
  ],
  entitySectorId: [
    "1 Sector Empresarial",
    "2 Centros de Investigación y Desarrollo Tecnológico",
    "3 Hospitales y Clínicas",
    "4 Instituciones privadas sin ánimo de lucro",
    "5 Instituciones de Educación",
    "6 Otro",
  ],
  populationConditionId: [
    "1 VULNERABILIDAD SOCIAL -Violencia Intrafamiliar",
    "2 VULNERABILIDAD SOCIAL - Violencia sexual",
    "3 VULNERABILIDAD SOCIAL - Riesgo o abandono",
    "4 VULNERABILIDAD SOCIAL - Habitante de calle",
    "5 VULNERABILIDAD SOCIAL - Mujeres cabeza de familia",
    "6 VULNERABILIDAD SOCIAL - Otro",
    "7 VULNERABILIDAD ECONÓMICA - Desempleo",
    "8 VULNERABILIDAD ECONÓMICA - Explotación laboral",
    "9 VULNERABILIDAD ECONÓMICA - Trafico de personas",
    "10 VULNERABILIDAD ECONÓMICA - Prostitución",
    "11 VULNERABILIDAD ECONÓMICA - Otro",
    "12 RECLUSIÓN",
    "13 CONSUMO DE SUSTANCIAS PSICOACTIVAS",
    "14 NECESIDADES EDUCATIVAS ESPECIALES -Personas en condición de discapacidad",
    "15 NECESIDADES EDUCATIVAS ESPECIALES - Personas con talentos excepcionales",
    "16 HABITANTES DE FRONTERA",
    "17 AFECTADOS POR LA VIOLENCIA - Desplazamiento",
    "18 AFECTADOS POR LA VIOLENCIA - Reincorporación",
    "19 AFECTADOS POR LA VIOLENCIA - Desmovilización",
    "20 AFECTADOS POR LA VIOLENCIA - Victimas de Minas antipersonal",
    "21 AFECTADOS POR LA VIOLENCIA - Secuestro",
    "22 GRUPOS ÉTNICOS - Indígenas",
    "23 GRUPOS ÉTNICOS - Afrocolombianos",
    "24 GRUPOS ÉTNICOS - Rrom o Gitano",
    "25 Otra",
  ],
  populationGroupId: [
    "1 Familia",
    "2 Géneros",
    "3 Profesionales",
    "4 Grupos étnicos",
    "5 Campesinos",
    "6 Mujeres",
    "7 Empleados",
    "8 Comunidades",
    "9 Empresas, Mypimes",
    "10 Entidades Gubernamentales",
    "11 Otro",
  ],
  modality: ["1. Presencial", "2. Virtual", "3. Dual"],
} as const;

export function getSniesYearOptions(referenceYear = new Date().getFullYear()) {
  return Array.from({ length: referenceYear + 5 - 2000 + 1 }, (_, index) => String(2000 + index));
}

export function getSniesSelectOptions(key: SniesSelectKey, referenceYear = new Date().getFullYear()): readonly string[] {
  return key === "year" ? getSniesYearOptions(referenceYear) : SNIES_SELECT_OPTIONS[key];
}

export function createEmptySniesRow(activity?: {
  name?: string;
  startDate?: string;
  endDate?: string;
  department?: string;
  objective?: string;
  description?: string;
  product?: string;
  modality?: string;
}): SniesRow {
  return {
    year: String(new Date().getFullYear()),
    period: "I",
    program: activity?.department ?? "",
    activityName: activity?.name ?? "",
    objective: activity?.objective ?? "",
    description: activity?.description ?? "",
    product: activity?.product ?? "",
    researchLine: "",
    socialInteractionLine: "",
    academicIntegrationLine: "",
    socialProgramsLine: "",
    extensionLine: "",
    volunteeringLine: "",
    socialTransformationLine: "",
    alliedOrganization: "",
    hasAgreement: "",
    identificationType: "",
    leaderId: "",
    leaderFirstNames: "",
    leaderLastNames: "",
    leaderPhone: "",
    leaderEmail: "",
    leaderRole: "",
    startDate: activity?.startDate ?? "",
    endDate: activity?.endDate ?? activity?.startDate ?? "",
    totalHours: "",
    workAreaId: "",
    nationalEntityId: "",
    nationalSourceId: "",
    fundingValue: "",
    entitySectorId: "",
    populationConditionId: "",
    populationGroupId: "",
    participantsEarlyChildhood: "",
    participantsChildren: "",
    participantsYouth: "",
    participantsAdults: "",
    participantsOlderAdults: "",
    studentsParticipants: "",
    graduatesParticipants: "",
    teachersParticipants: "",
    administratorsParticipants: "",
    externalParticipants: "",
    modality: activity?.modality ?? "",
    evidenceLink: "",
  };
}
