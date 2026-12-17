/** Reportes del portal de administración (BI Publisher). */
export type ReportKind = 'general' | 'terminations';

/** Formato del archivo de exportación (/reports/{kind}/export). */
export type ExportFormat = 'csv' | 'xlsx';

export interface ReportPage {
  rows: Record<string, string | number>[];
  limit: number;
  offset: number;
  hasMore: boolean;
}

export interface ReportColumn {
  key: string;
  label: string;
  /** Alineación de la celda; números a la derecha. */
  numeric?: boolean;
}

/** Columnas del reporte general (18) en el orden del SQL de BI Publisher. */
export const GENERAL_COLUMNS: ReportColumn[] = [
  { key: 'employeeNumber', label: 'Número de Empleado' },
  { key: 'personNumber', label: 'Número de Persona (Célula)' },
  { key: 'name', label: 'Nombre del Colaborador' },
  { key: 'hireDate', label: 'Fecha de Ingreso' },
  { key: 'seniorityDate', label: 'Fecha de Antigüedad' },
  { key: 'company', label: 'Empresa' },
  { key: 'direction', label: 'Dirección C-LEVEL' },
  { key: 'department', label: 'Departamento' },
  { key: 'decisionDays', label: 'Días por Decisión', numeric: true },
  { key: 'executiveDays', label: 'Días por Beneficio Directivo', numeric: true },
  { key: 'additionalDays', label: 'Días Adicionales', numeric: true },
  { key: 'previousDays', label: 'Días Pendientes del Año Anterior', numeric: true },
  { key: 'decisionUsed', label: 'Disfrutados de Días por Decisión', numeric: true },
  { key: 'executiveUsed', label: 'Disfrutados de Días por Beneficio Directivo', numeric: true },
  { key: 'additionalUsed', label: 'Disfrutados de Días Adicionales', numeric: true },
  { key: 'previousUsed', label: 'Disfrutados de Días Pendientes del Año Pasado', numeric: true },
  { key: 'scheduledDays', label: 'Días Agendados por Disfrutar', numeric: true },
  { key: 'remainingDays', label: 'Total de Vacaciones Pendientes', numeric: true }
];

/** Columnas del reporte de bajas (7) en el orden del SQL de BI Publisher. */
export const TERMINATION_COLUMNS: ReportColumn[] = [
  { key: 'employeeNumber', label: 'Número del Colaborador' },
  { key: 'name', label: 'Nombre del Colaborador' },
  { key: 'pendingDays', label: 'Días de Vacaciones Pendientes', numeric: true },
  { key: 'position', label: 'Posición' },
  { key: 'department', label: 'Departamento' },
  { key: 'region', label: 'Región' },
  { key: 'terminationDate', label: 'Fecha de Baja del Colaborador' }
];
