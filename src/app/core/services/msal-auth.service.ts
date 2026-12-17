import { inject, Injector, runInInjectionContext } from "@angular/core";
import { MSAL_GUARD_CONFIG, MsalGuardConfiguration, MsalService } from "@azure/msal-angular";
import { RedirectRequest } from "@azure/msal-browser";
import { getUserByEmployeeId } from "../../shared/services/user-api.service";
import { setLoadingProfile, setLoadingUserApi, setMsalProfile, setProfileError, setUserApiData, setUserApiError } from "../signals";
import { loadUserProfile as loadProfile } from "./msal-profile.service";
import { getActiveAccount, getAccessToken as getToken, hasActiveAccount } from "./msal-token.service";
import { ApiCacheService } from "./api-cache.service";
import { clearPortalAccess } from "../signals/portal-access.signal";
import { setEmpleadoData } from "../signals/empleado-data.signal";

/**
 * Servicio de autenticación MSAL para operaciones de login y gestión de perfiles
 */

/**
 * Inicia sesión mediante redirección a Microsoft Entra ID
 * @param injector Injector de Angular para el contexto de inyección
 */
export function loginRedirect(injector: Injector): void {
  runInInjectionContext(injector, () => {
    const authService = inject(MsalService);
    const msalGuardConfig = inject(MSAL_GUARD_CONFIG) as unknown as MsalGuardConfiguration;
    
    if (msalGuardConfig.authRequest) {
      authService.loginRedirect({
        ...msalGuardConfig.authRequest,
      } as RedirectRequest);
    } else {
      authService.loginRedirect();
    }
  });
}

/**
 * Borra los datos de la sesión del portal (empleado, permisos y caché de API).
 * Se usa al cerrar sesión y cuando MSAL ya no tiene cuenta (sesión vencida o caché
 * de MSAL borrada), para que en un equipo compartido nadie vea datos del anterior y
 * no quede una "sesión fantasma" con datos guardados pero sin token.
 */
export function clearSessionData(): void {
  clearPortalAccess();
  setEmpleadoData(null);
  ApiCacheService.clear();
}

/**
 * Cierra sesión y redirige al logout de Microsoft Entra ID
 * @param injector Injector de Angular para el contexto de inyección
 */
export function logout(injector: Injector): void {
  clearSessionData();
  runInInjectionContext(injector, () => {
    const authService = inject(MsalService);
    authService.logoutRedirect();
  });
}

/**
 * Carga perfil de usuario desde Microsoft Graph y datos del API local
 * @param injector Injector de Angular para el contexto de inyección
 */
export function loadUserProfile(injector: Injector): void {
  setLoadingProfile(true);
  
  loadProfile(injector).subscribe({
    next: (profile) => {
      setMsalProfile(profile);
      
      // Cargar datos del API local si existe employeeId
      if (profile.employeeId) {
        const employeeIdNumber = parseInt(profile.employeeId, 10);
        if (!isNaN(employeeIdNumber)) {
          loadUserApiData(employeeIdNumber);
        }
      }
    },
    error: (error) => {
      if (error.status !== 401 && error.status !== 403) {
        setProfileError(error.message || 'Error al cargar perfil');
      } else {
        setLoadingProfile(false);
      }
    }
  });
}

/**
 * Carga datos de empleado desde API local
 * @param employeeId Número de empleado
 */
export function loadUserApiData(employeeId: number): void {
  const injector = inject(Injector);
  setLoadingUserApi(true);
  
  runInInjectionContext(injector, () => {
    getUserByEmployeeId(employeeId).subscribe({
      next: (userData) => setUserApiData(userData || null),
      error: (error) => {
        console.warn('Error al cargar datos del API local:', error);
        setUserApiError(error.message || 'Error al cargar datos del API local');
      }
    });
  });
}


/**
 * Obtiene token de acceso para scopes especificados
 * @param injector Injector de Angular para el contexto de inyección
 * @param scopes Array de scopes requeridos
 * @returns Promise con token de acceso
 */
export function getAccessToken(injector: Injector, scopes: string[] = ['User.Read']): Promise<string> {
  return new Promise((resolve, reject) => {
    getToken(injector, scopes).subscribe({
      next: (token) => resolve(token),
      error: (error) => reject(error)
    });
  });
}

/**
 * Verifica si existe una cuenta activa autenticada
 * @param injector Injector de Angular para el contexto de inyección
 * @returns Estado de autenticación
 */
export function isAuthenticated(injector: Injector): boolean {
  return hasActiveAccount(injector);
}

/**
 * Obtiene información de la cuenta activa
 * @param injector Injector de Angular para el contexto de inyección
 * @returns Datos de cuenta o null
 */
export function getActiveAccountInfo(injector: Injector): any {
  return getActiveAccount(injector);
}