/** KPIs de Estructura Organizacional (GET /team/kpis → data.response.kpis). Foto horaria por gerente. */
export interface TeamKpis {
  /** Personas de todo el subárbol del gerente. */
  total: number;
  /** total - enVacaciones */
  activos: number;
  /** Con vacaciones aprobadas que cubren hoy. */
  enVacaciones: number;
  /** Vacaciones aprobadas o pendientes que inician de mañana a hoy+7. */
  proximas7d: number;
  /** Fecha y hora de la foto (America/Mexico_City, yyyy-MM-ddTHH:mm:ss). */
  asOf: string;
}
