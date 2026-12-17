import { inject } from '@angular/core';
import { Router, CanActivateFn } from '@angular/router';
import { currentRole, papelGestion, UserRole } from '../signals/menu-role.signal';

/**
 * Guard para restringir el acceso a rutas basado en el rol del usuario
 * @param allowedRoles Lista de roles que tienen permiso para acceder a la ruta
 */
export const roleGuard = (allowedRoles: UserRole[]): CanActivateFn => {
  return () => {
    const router = inject(Router);
    const role = currentRole();

    if (allowedRoles.includes(role)) {
      return true;
    }

    console.warn(`Acceso denegado a la ruta. Rol actual: ${role}. Roles permitidos: ${allowedRoles.join(', ')}`);
    router.navigate(['/home']);
    return false;
  };
};

/**
 * Guard que restringe rutas exclusivas de manager.
 * Quien no actúa como líder (solo suplente, o líder trabajando con papel de suplente)
 * es redirigido a /solicitud-vacaciones-colab.
 */
export const managerOnlyGuard: CanActivateFn = () => {
  const router = inject(Router);

  if (papelGestion() === 'LIDER') return true;

  router.navigate(['/solicitud-vacaciones-colab']);
  return false;
};
