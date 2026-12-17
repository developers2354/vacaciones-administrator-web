/** Mapa único de estatus de una solicitud: misma etiqueta, color e ícono en todo el portal. */
export type EstatusVariante = 'pending' | 'success' | 'danger' | 'info' | 'neutral';
export type EstatusIcono = 'reloj' | 'check' | 'cruz' | 'flechas' | 'linea';

export interface EstatusVisual {
  etiqueta: string;
  variante: EstatusVariante;
  icono: EstatusIcono;
}

const ESTATUS: Record<string, EstatusVisual> = {
  pendiente:  { etiqueta: 'Pendiente',  variante: 'pending', icono: 'reloj' },
  aprobada:   { etiqueta: 'Aprobada',   variante: 'success', icono: 'check' },
  autorizada: { etiqueta: 'Autorizada', variante: 'success', icono: 'check' },
  completada: { etiqueta: 'Completada', variante: 'success', icono: 'check' },
  rechazada:  { etiqueta: 'Rechazada',  variante: 'danger',  icono: 'cruz' },
  reagendada: { etiqueta: 'Reagendada', variante: 'info',    icono: 'flechas' },
  cancelada:  { etiqueta: 'Cancelada',  variante: 'neutral', icono: 'linea' }
};

/** Oracle y las pantallas usan formas masculinas (aprobado, rechazado, reagendado); se unifican en femenino (la solicitud). */
const SINONIMOS: Record<string, string> = {
  aprobado: 'aprobada',
  rechazado: 'rechazada',
  reagendado: 'reagendada',
  cancelado: 'cancelada'
};

export function estatusVisual(estatus: string | null | undefined): EstatusVisual {
  const clave = (estatus ?? '').trim().toLowerCase();
  const visual = ESTATUS[SINONIMOS[clave] ?? clave];
  if (visual) return visual;
  const texto = (estatus ?? '').trim();
  return { etiqueta: texto ? texto.charAt(0).toUpperCase() + texto.slice(1) : 'Sin estatus', variante: 'neutral', icono: 'linea' };
}
