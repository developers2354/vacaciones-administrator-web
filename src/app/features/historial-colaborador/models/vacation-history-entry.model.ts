export type VacationRequestStatus =
    | 'completada'
    | 'autorizada'
    | 'rechazada'
    | 'cancelada'
    | 'pendiente'
    | 'aprobada'
    | 'rechazado'
    | 'reagendado';

export interface VacationHistoryEntry {
  fechaVacaciones: string;
  diasTomados: string;
  estatus: VacationRequestStatus;
  autorizo: string;
  observaciones: string;
}
