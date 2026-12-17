import { inject, Injector, runInInjectionContext } from '@angular/core';
import { MsalBroadcastService, MsalService } from '@azure/msal-angular';
import { InteractionRequiredAuthError, InteractionStatus } from '@azure/msal-browser';
import { catchError, filter, from, map, Observable, switchMap, take, throwError } from 'rxjs';

/**
 * Servicio de tokens MSAL con gestión de tokens de acceso y fallback
 */

/** Evita lanzar varios redirects a la vez cuando expiran los tokens y hay peticiones en paralelo. */
let redirectEnCurso = false;

/**
 * Obtiene un token de acceso de forma silenciosa con fallback a interactive
 * @param injector Injector de Angular para el contexto de inyección
 * @param scopes Array de scopes requeridos para el token
 * @returns Observable que emite el token de acceso
 * @throws Error si no hay cuenta activa disponible o falla la autenticación
 */
export function getAccessToken(injector: Injector, scopes: string[]): Observable<string> {
  return runInInjectionContext(injector, () => {
    const authService = inject(MsalService);
    const broadcastService = inject(MsalBroadcastService);

    // Esperar a que MSAL se inicialice y a que no haya una interaccion en
    // curso (p. ej. procesando el #code= del redirect al refrescar o al volver
    // del login). Si se pide el token antes, aun no hay cuenta activa.
    return from(authService.instance.initialize()).pipe(
      switchMap(() => broadcastService.inProgress$.pipe(
        filter(status => status === InteractionStatus.None),
        take(1)
      )),
      switchMap(() => {
        let activeAccount = authService.instance.getActiveAccount();

        // Respaldo: tras un refresh la cuenta existe en cache pero puede no
        // estar marcada como activa todavia.
        if (!activeAccount) {
          const accounts = authService.instance.getAllAccounts();
          if (accounts.length > 0) {
            activeAccount = accounts[0];
            authService.instance.setActiveAccount(activeAccount);
          }
        }

        if (!activeAccount) {
          return throwError(() => new Error('No active account available'));
        }
        
        return authService.acquireTokenSilent({
          scopes,
          account: activeAccount
        }).pipe(
          map(result => result.accessToken),
          catchError(error => {
            // Fallback a interactive login si el token expiró o se requiere interacción
            if (error instanceof InteractionRequiredAuthError) {
              if (redirectEnCurso) {
                return throwError(() => new Error('Redirect already in progress'));
              }
              redirectEnCurso = true;
              console.warn('[MsalTokenService] La sesión expiró, se solicita iniciar sesión de nuevo');
              return from(authService.acquireTokenRedirect({
                scopes,
                account: activeAccount
              })).pipe(
                map(() => {
                  throw new Error('Redirect initiated - token will be available after redirect');
                })
              );
            }
            
            // Para otros errores, propagar el error original
            console.error('[MsalTokenService] Error al obtener token:', error);
            return throwError(() => error);
          })
        );
      }),
      catchError(initError => {
        console.error('[MsalTokenService] Error al inicializar MSAL:', initError);
        return throwError(() => new Error('MSAL initialization failed'));
      })
    );
  });
}

/**
 * Verifica si existe una cuenta activa
 * @param injector Injector de Angular para el contexto de inyección
 * @returns true si hay una cuenta activa, false en caso contrario
 */
export function hasActiveAccount(injector: Injector): boolean {
  return runInInjectionContext(injector, () => {
    const authService = inject(MsalService);
    return !!authService.instance.getActiveAccount();
  });
}

/**
 * Obtiene la información de la cuenta activa
 * @param injector Injector de Angular para el contexto de inyección
 * @returns Objeto con la información de la cuenta activa o null si no existe
 */
export function getActiveAccount(injector: Injector): any {
  return runInInjectionContext(injector, () => {
    const authService = inject(MsalService);
    return authService.instance.getActiveAccount();
  });
}