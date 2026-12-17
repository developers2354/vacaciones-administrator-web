import { inject } from '@angular/core';
import { toObservable } from '@angular/core/rxjs-interop';
import { CanActivateFn, Router, UrlTree } from '@angular/router';
import { Observable, of } from 'rxjs';
import { catchError, filter, map, take, timeout } from 'rxjs/operators';
import { ToastService } from '../../layouts/components/general/toast.service';
import { hasPortalPermission, PortalPermission, portalAccessLoaded } from '../signals/portal-access.signal';

/** Tiempo máximo que el guard espera a que lleguen los permisos (deep-link / recarga). */
const ACCESS_WAIT_MS = 10000;

/**
 * Guard de las rutas del portal de administración.
 *
 * Espera a que se consulte el perfil del usuario (GET /employee/{num} con permisos[], ver
 * VacacionesService.inicializarDatosEmpleado) y deja pasar solo si incluyen `permission`.
 * Esto solo evita mostrar pantallas: la validación real la hace el backend (403).
 */
export function portalPermissionGuard(permission: PortalPermission): CanActivateFn {
  return (): Observable<boolean | UrlTree> => {
    const router = inject(Router);
    const toast = inject(ToastService);

    const deny = (): UrlTree => {
      toast.show('No tienes permiso para esta opción.', 'warning');
      return router.createUrlTree(['/home']);
    };

    return toObservable(portalAccessLoaded).pipe(
      filter(loaded => loaded),
      take(1),
      timeout(ACCESS_WAIT_MS),
      map(() => hasPortalPermission(permission) ? true : deny()),
      catchError(() => of(deny()))
    );
  };
}
