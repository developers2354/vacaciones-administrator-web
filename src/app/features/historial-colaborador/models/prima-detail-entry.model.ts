/**
 * Estatus de un registro en el detalle de prima vacacional
 */
export type PrimaDetailEstatus = 'pendiente' | 'retrasada' | 'pagada';

/**
 * Una fila del modal "Detalle de prima"
 */
export interface PrimaDetailEntry {
  fechaPago: string;
  estatus: PrimaDetailEstatus;
  autorizo: string;
  editarFecha?: string;
}
