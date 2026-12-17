import { inject } from '@angular/core';
import { toObservable } from '@angular/core/rxjs-interop';
import { CanActivateFn, Router, UrlTree } from '@angular/router';
import { Observable, of } from 'rxjs';
import { catchError, filter, map, take, timeout } from 'rxjs/operators';
import { ToastService } from '../../layouts/components/general/toast.service';
import { FeatureKey, isFeatureEnabled, portalAccessLoaded } from '../signals/portal-access.signal';

/** Tiempo máximo que el guard espera a que llegue el perfil (deep-link / recarga). */
const ACCESS_WAIT_MS = 10000;

/**
 * Guard de pantallas controladas por una funcionalidad global (feature flag), p. ej.
 * RF22 "Días adicionales". Espera a que se consulte el perfil (GET /employee/{num}, que trae
 * `funcionalidades`) y deja pasar solo si la funcionalidad está prendida (falla cerrado).
 * Es comodidad: el backend rechaza la operación con 409/4016 aunque se entre por URL.
 */
export function featureEnabledGuard(feature: FeatureKey): CanActivateFn {
  return (): Observable<boolean | UrlTree> => {
    const router = inject(Router);
    const toast = inject(ToastService);

    const deny = (): UrlTree => {
      toast.show('Esta opción está deshabilitada por Administración de Personal.', 'warning');
      return router.createUrlTree(['/home']);
    };

    return toObservable(portalAccessLoaded).pipe(
      filter(loaded => loaded),
      take(1),
      timeout(ACCESS_WAIT_MS),
      map(() => isFeatureEnabled(feature) ? true : deny()),
      catchError(() => of(deny()))
    );
  };
}
