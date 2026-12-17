import { computed, signal } from '@angular/core';
import { empleadoDataSignal, setEmpleadoData } from './empleado-data.signal';

/** Permisos del portal de administración (los calcula el backend a partir de portal_permisos). */
export type PortalPermission =
  | 'REPORTS_READ'
  | 'TERMINATIONS_READ'
  | 'GUIDELINES_WRITE'
  | 'TERMINATION_GRANTS_WRITE'
  | 'FEATURE_FLAGS_WRITE';

/**
 * Funcionalidades globales (feature flags) que el backend manda en GET /employee/{num}
 * como `funcionalidades: { diasAdicionales: true }` (claves en camelCase).
 *   diasAdicionales → RF22 "Días adicionales" (clave DIAS_ADICIONALES en BD).
 */
export type FeatureKey = 'diasAdicionales';

/**
 * Estado de la consulta del perfil (GET /employee/{num}) en esta carga de la app.
 * El perfil trae roles[] y permisos[]; los permisos del portal solo se toman de un
 * perfil consultado en esta carga (no del guardado en localStorage) y, si la consulta
 * falla, quedan vacíos (falla cerrado). Ocultar menús es comodidad: la validación real
 * es el 403 de la API.
 */
const _perfilConsultado = signal(false);
const _perfilVigente = signal(false);

/** true cuando ya terminó la consulta del perfil en esta carga (con éxito o error). */
export const portalAccessLoaded = _perfilConsultado.asReadonly();

export function marcarPerfilConsultado(exito: boolean): void {
  _perfilVigente.set(exito);
  _perfilConsultado.set(true);
}

export function clearPortalAccess(): void {
  _perfilVigente.set(false);
  _perfilConsultado.set(false);
}

export const permisosPortal = computed<PortalPermission[]>(() =>
  _perfilVigente() && Array.isArray(empleadoDataSignal()?.permisos) ? empleadoDataSignal().permisos : []
);

export function hasPortalPermission(permission: PortalPermission | undefined | null): boolean {
  if (!permission) return false;
  return permisosPortal().includes(permission);
}

/**
 * Funcionalidades globales del perfil consultado en esta carga. Igual que los permisos,
 * no se toman del perfil guardado en localStorage y, si la consulta falla, quedan vacías.
 */
export const funcionalidadesPortal = computed<Partial<Record<FeatureKey, boolean>>>(() => {
  const f = _perfilVigente() ? empleadoDataSignal()?.funcionalidades : null;
  return f && typeof f === 'object' && !Array.isArray(f) ? f : {};
});

/**
 * true solo si el backend dijo explícitamente que la funcionalidad está prendida.
 * Falla cerrado: si falta la clave o el perfil no se pudo leer, se considera apagada.
 * Ocultar la opción es comodidad: el backend rechaza la operación (409/4016) de todos modos.
 */
export function isFeatureEnabled(feature: FeatureKey | undefined | null): boolean {
  if (!feature) return false;
  return funcionalidadesPortal()[feature] === true;
}

/**
 * Actualiza en el perfil local el valor de una funcionalidad (p. ej. tras cambiarla en
 * "Funcionalidades") para que el menú del propio administrador cambie al momento.
 */
export function setFuncionalidadLocal(feature: FeatureKey, habilitado: boolean): void {
  const actual = empleadoDataSignal();
  if (!actual) return;
  setEmpleadoData({ ...actual, funcionalidades: { ...(actual.funcionalidades ?? {}), [feature]: habilitado } });
}
