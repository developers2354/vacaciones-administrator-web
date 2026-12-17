import { AppSettings } from '../../models/app-settings.model';
import { appSettings } from './app-settings.signal';

/**
 * Utilidades para trabajar con las signals de configuración
 * La configuración se carga una sola vez al inicio y no cambia
 */

/**
 * Obtiene un valor específico de la configuración
 * @param key Clave del valor a obtener
 * @returns El valor de la configuración o undefined si no existe
 */
export function getValue<T>(key: string): T | undefined {
  const currentAppSettings = appSettings();
  return currentAppSettings?.[key] as T;
}

/**
 * Obtiene el valor actual completo de la configuración
 * @returns La configuración actual
 */
export function getAppSettings(): AppSettings | null {
  return appSettings();
}
