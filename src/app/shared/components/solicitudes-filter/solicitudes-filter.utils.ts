import { SolicitudesFilterModel } from './solicitudes-filter.model';

export interface RequestItem {
  employee: string;
  empNumber: string;
  dates: string;
  status: string;
  merged?: boolean;
  [key: string]: unknown;
}

/**
 * Mapea el status de la solicitud a las categorías del filtro
 */
function matchesEstatus(status: string, filter: SolicitudesFilterModel): boolean {
  const statusNorm = (status || '').toLowerCase();
  const matches: boolean[] = [];
  if (filter.estatusAprobados) matches.push(statusNorm === 'aprobado');
  if (filter.estatusCancelados) matches.push(statusNorm === 'rechazado');
  if (filter.estatusReagendados) matches.push(statusNorm === 'reajendada' || statusNorm === 'reagendado');
  if (matches.length === 0) return true;
  return matches.some(m => m);
}

/**
 * Filtra la lista de solicitudes según el modelo de filtros.
 * El filtrado por mes/año y nombre se delega al servidor vía getTeamData;
 * aquí solo aplican los filtros locales (estatus, empalmados).
 */
export function filterRequests<T extends RequestItem>(
  requests: T[],
  filter: SolicitudesFilterModel
): T[] {
  return requests.filter(req => {
    if (!filter.mostrarEmpalmados && req.merged) return false;
    if (!matchesEstatus(req.status, filter)) return false;
    return true;
  });
}
