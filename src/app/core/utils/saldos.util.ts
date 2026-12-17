/**
 * Saldos de vacaciones y próximas vacaciones, derivados de las respuestas de
 * VacacionesService. Funciones puras compartidas por Home y Agendar vacaciones.
 */

export interface SaldoConcepto {
  concepto: string;
  dias: number;
  fechaLimite: string | null;
}

export interface PeriodoVacaciones {
  fec_ini: string;
  fec_fin: string;
  num_dias: number | string;
  nom_estatus: string;
  [key: string]: unknown;
}

/**
 * RF29: saldos disponibles por concepto, en el orden del documento.
 * Se derivan de los tipos de vacaciones (cada plan trae diasDisponibles);
 * "Días por Beneficio Directivo" solo aparece si el colaborador tiene ese plan.
 */
export function saldosPorConcepto(vacationTypes: any[]): SaldoConcepto[] {
  const tipos = Array.isArray(vacationTypes) ? vacationTypes : [];
  const conceptos = [
    { concepto: 'Días por Decisión', match: (n: string) => n.includes('antig') || n.includes('decisi'), siempre: true },
    { concepto: 'Días por Beneficio Directivo', match: (n: string) => n.includes('directiv'), siempre: false },
    { concepto: 'Días adicionales', match: (n: string) => n.includes('adicional'), siempre: true },
    { concepto: 'Días Pendientes del Año Anterior', match: (n: string) => n.includes('pendiente'), siempre: true }
  ];
  return conceptos
    .map(c => {
      const coincidencias = tipos.filter(t => c.match(String(t?.name ?? '').toLowerCase()));
      return {
        concepto: c.concepto,
        existe: coincidencias.length > 0,
        siempre: c.siempre,
        dias: coincidencias.reduce((acc, t) => acc + Number(t?.diasDisponibles ?? 0), 0),
        fechaLimite: coincidencias[0]?.fechaLimite ?? null
      };
    })
    .filter(c => c.existe || c.siempre)
    .map(({ concepto, dias, fechaLimite }) => ({ concepto, dias, fechaLimite }));
}

export function totalSaldo(saldos: SaldoConcepto[]): number {
  return saldos.reduce((acc, s) => acc + s.dias, 0);
}

const ESTATUS_EXCLUIDOS = ['cancelada', 'rechazada', 'rechazado'];

/** Hasta `n` periodos que inician hoy o después, sin cancelados/rechazados, del más próximo al más lejano. */
export function proximasVacaciones(periodos: PeriodoVacaciones[], hoy: Date = new Date(), n = 3): PeriodoVacaciones[] {
  const hoyIso = [
    hoy.getFullYear(),
    String(hoy.getMonth() + 1).padStart(2, '0'),
    String(hoy.getDate()).padStart(2, '0')
  ].join('-');
  return (Array.isArray(periodos) ? periodos : [])
    .filter(p => typeof p?.fec_ini === 'string' && p.fec_ini.slice(0, 10) >= hoyIso)
    .filter(p => !ESTATUS_EXCLUIDOS.includes(String(p.nom_estatus ?? '').toLowerCase()))
    .sort((a, b) => a.fec_ini.localeCompare(b.fec_ini))
    .slice(0, n);
}

const ESTATUS_LABEL: Record<string, string> = {
  completada: 'Completada',
  autorizada: 'Autorizada',
  aprobada: 'Aprobada',
  rechazada: 'Rechazada',
  rechazado: 'Rechazado',
  cancelada: 'Cancelada',
  pendiente: 'Pendiente',
  reagendado: 'Reagendado'
};

export function estatusLabel(estatus: string): string {
  return ESTATUS_LABEL[String(estatus ?? '').toLowerCase()] ?? estatus;
}

/** Severidad de p-tag para un estatus de solicitud (mismo criterio que Vacaciones agendadas). */
export function estatusSeverity(estatus: string): 'success' | 'secondary' | 'info' | 'warn' | 'danger' {
  switch (String(estatus ?? '').toLowerCase()) {
    case 'completada':
    case 'autorizada':
    case 'aprobada':
      return 'success';
    case 'rechazada':
    case 'rechazado':
      return 'danger';
    case 'pendiente':
    case 'reagendado':
      return 'warn';
    case 'cancelada':
      return 'secondary';
    default:
      return 'info';
  }
}
