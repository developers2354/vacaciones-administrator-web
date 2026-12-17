export type PrimaStatus = 'pendiente' | 'proceso' | 'pagado' | 'anio-cero';

export interface HistorialRecord {
  employeeName: string;
  employeeId: string;
  personId: string;
  assignmentId?: string;
  legalEntityId?: string;
  employeeCategory: string;
  profileImageUrl?: string | null;
  initials?: string;
  fechaPagoPrima: string;
  primaStatus: PrimaStatus | null;
}
