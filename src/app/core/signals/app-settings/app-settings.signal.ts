import { computed, signal } from '@angular/core';
import { AppSettings } from '../../models/app-settings.model';

/**
 * Estado global de configuración de aplicación
 */

// Estado privado
const _appSettings = signal<AppSettings | null>(null);

// Selectores de solo lectura
export const appSettings = _appSettings.asReadonly();

// Selectores computados
export const isAppConfigLoaded = computed(() => !!_appSettings());

// Acciones
export function setAppSettings(newAppSettings: AppSettings): void {
  _appSettings.set(newAppSettings);
}
