import { USER_MESSAGES } from '../constants/user-messages.constants';

/**
 * Devuelve un mensaje LIMPIO para el usuario a partir de cualquier error HTTP.
 * Regla: nunca expone texto técnico del backend; solo usa el campo explícito
 * `messageUser` si el backend lo envía; en caso contrario mapea por código HTTP.
 */
export function getUserMessage(error: any): string {
  // Sin respuesta del servidor (red o error de cliente)
  if (!error || error.error instanceof ErrorEvent || error.status === 0) {
    return USER_MESSAGES.CONNECTION;
  }
  // Campo explícito y confiable del backend (si algún día se estandariza)
  if (error.error?.messageUser) {
    return error.error.messageUser;
  }
  const status: number = typeof error.status === 'number' ? error.status : 0;
  if (status === 401) return USER_MESSAGES.UNAUTHORIZED;
  if (status === 403) return USER_MESSAGES.FORBIDDEN;
  if (status === 404) return USER_MESSAGES.NOT_FOUND;
  if (status >= 500) return USER_MESSAGES.SERVER;        // 5xx: técnico, jamás texto del backend
  if (status >= 400) return USER_MESSAGES.VALIDATION;    // 4xx: negocio genérico
  return USER_MESSAGES.GENERIC;
}

/**
 * Codigos de negocio del portal de administracion (permisos y lineamientos) cuyo
 * `message` redacta el propio backend para el usuario (no es detalle tecnico):
 *   4001 validacion (p. ej. "No puedes modificar tus propios permisos.")
 *   4002 no encontrado de negocio · 4013 sin permiso · 4014 version desactualizada (412)
 *   4015 ultimo administrador del portal (409) · 4016 funcionalidad deshabilitada (409)
 */
const CODIGOS_MENSAJE_PORTAL = [4001, 4002, 4013, 4014, 4015, 4016];

/** Codigo con el que el backend indica que una funcionalidad (feature flag) esta apagada. */
export const CODIGO_FUNCIONALIDAD_DESHABILITADA = 4016;

/** true si el error es un 409/4016 (funcionalidad apagada por Administracion de Personal). */
export function esFuncionalidadDeshabilitada(error: any): boolean {
  const detalle = error?.error?.data?.response?.error
    ?? error?.error?.error
    ?? error?.error?.response?.error;
  return Number(detalle?.code) === CODIGO_FUNCIONALIDAD_DESHABILITADA;
}

/**
 * Mensaje para errores de las pantallas del portal de administracion. Usa el texto
 * del backend solo para los codigos de negocio conocidos; cualquier otro caso cae en
 * getUserMessage (mensaje generico por status HTTP).
 */
export function getPortalErrorMessage(error: any): string {
  const detalle = error?.error?.data?.response?.error
    ?? error?.error?.error
    ?? error?.error?.response?.error;
  const code = Number(detalle?.code);
  const message = typeof detalle?.message === 'string' ? detalle.message.trim() : '';
  if (CODIGOS_MENSAJE_PORTAL.includes(code) && message) return message;
  return getUserMessage(error);
}

/** Codigo con el que el backend reporta un empalme de fechas de ausencia. */
const CODIGO_FECHAS_EMPALMADAS = 5001;

/**
 * Detecta si el error corresponde a un empalme de fechas al guardar una
 * ausencia y, en ese caso, devuelve un mensaje propio para el usuario.
 *
 * Solo se usa el codigo de error para identificar el caso: el texto que envia
 * el backend NO se muestra, porque incluye detalle tecnico y la regla del
 * proyecto es no exponerlo. Cualquier otro error devuelve null para que el
 * llamador siga usando getUserMessage.
 */
export function getMensajeFechasEmpalmadas(error: any): string | null {
  // El detalle puede venir en distintos niveles segun como el gateway envuelva
  // la respuesta, por eso se revisan las rutas conocidas.
  const detalle = error?.error?.error
    ?? error?.error?.response?.error
    ?? error?.error?.data?.response?.error;

  if (!detalle || Number(detalle.code) !== CODIGO_FECHAS_EMPALMADAS) return null;

  return USER_MESSAGES.FECHAS_EMPALMADAS;
}
