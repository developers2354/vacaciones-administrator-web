/**
 * Mensajes de error orientados al usuario final (lenguaje claro, sin datos técnicos).
 * El detalle técnico se registra solo en logs, nunca se muestra al usuario.
 */
export const USER_MESSAGES = {
  CONNECTION:   'Problema de conexión. Verifica tu red e inténtalo de nuevo.',
  UNAUTHORIZED: 'Tu sesión expiró o no tienes permiso. Inicia sesión nuevamente.',
  FORBIDDEN:    'No tienes permisos para realizar esta acción.',
  NOT_FOUND:    'La información solicitada no está disponible.',
  VALIDATION:   'Revisa la información e inténtalo de nuevo.',
  // Textos del DEF 1.2.4 (Manejo de Errores y Excepciones)
  SERVER:       'Se ha detectado un error, favor de reportarlo por medio de Asistencia de Servicios Corporativos.',
  GENERIC:      'Se ha detectado un error, favor de reportarlo por medio de Asistencia de Servicios Corporativos.',
  FECHAS_PASADAS: 'No se pueden eliminar o modificar días agendados, de fechas anteriores al día de hoy.',
  SUPLENTE_DE_VACACIONES: 'No se puede agregar a esta persona como suplente, debido a que durante ese periodo se encuentra de vacaciones.',
  FECHAS_EMPALMADAS: 'El día de vacaciones que intenta agendar está empalmado, por favor selecciona otra fecha.'
} as const;
