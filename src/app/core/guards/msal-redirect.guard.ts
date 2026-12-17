import { inject } from '@angular/core';
import { CanActivateFn, Router, UrlMatchResult, UrlSegment } from '@angular/router';
import { MsalBroadcastService, MsalService } from '@azure/msal-angular';
import { InteractionStatus } from '@azure/msal-browser';
import { filter, map, take } from 'rxjs';

/**
 * Con withHashLocation(), Azure regresa a `/#code=...&state=...` y el router
 * intenta interpretar ese fragmento como una ruta (error NG04002).
 * Este matcher reconoce la respuesta de autenticación para que no falle.
 */
export function msalRedirectMatcher(segments: UrlSegment[]): UrlMatchResult | null {
  const primero = decodeURIComponent(segments[0]?.path ?? '');
  return /^(code|state|error|client_info|session_state)=/.test(primero)
    ? { consumed: segments }
    : null;
}

/**
 * Espera a que MSAL termine de procesar el redirect (handleRedirectObservable)
 * y luego navega a /home si hay sesión, o a /landing si no.
 */
export const msalRedirectGuard: CanActivateFn = () => {
  const router = inject(Router);
  const authService = inject(MsalService);
  const broadcastService = inject(MsalBroadcastService);

  return broadcastService.inProgress$.pipe(
    filter(status => status === InteractionStatus.None),
    take(1),
    map(() => {
      const hayCuenta = !!authService.instance.getActiveAccount()
        || authService.instance.getAllAccounts().length > 0;
      return router.parseUrl(hayCuenta ? '/home' : '/landing');
    })
  );
};
