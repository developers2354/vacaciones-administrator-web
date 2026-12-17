export interface SolicitudesFilterModel {
  equipos: string;
  nombreEmpleado: string;
  month: number | null;
  year: number | null;
  estatusAprobados: boolean;
  estatusCancelados: boolean;
  estatusReagendados: boolean;
  mostrarEmpalmados: boolean;
}

export const INITIAL_FILTER: SolicitudesFilterModel = {
  equipos: '',
  nombreEmpleado: '',
  month: null,
  year: null,
  estatusAprobados: false,
  estatusCancelados: false,
  estatusReagendados: false,
  mostrarEmpalmados: true,
};

/** Cuántos criterios difieren del filtro inicial (para el indicador de la barra). */
export function contarFiltros(f: SolicitudesFilterModel): number {
  return [
    !!f.equipos,
    !!f.nombreEmpleado.trim(),
    f.month !== null,
    f.estatusAprobados,
    f.estatusCancelados,
    f.estatusReagendados,
    f.mostrarEmpalmados !== INITIAL_FILTER.mostrarEmpalmados,
  ].filter(Boolean).length;
}
