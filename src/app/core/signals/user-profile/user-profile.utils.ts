import { msalProfileSignal, isUserAuthenticated } from './user-profile.signal';

/**
 * Utilidades para trabajar con el estado del perfil de usuario
 * La organización requiere autenticación obligatoria
 */

/**
 * Obtiene el perfil de usuario actual
 * @returns El perfil de usuario o null si no está cargado
 */
export function getUserProfile() {
  return msalProfileSignal();
}

/**
 * Verifica si el usuario está autenticado
 * @returns true si está autenticado, false en caso contrario
 */
export function getAuthenticationState(): boolean {
  return isUserAuthenticated();
}