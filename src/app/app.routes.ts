import { Routes } from '@angular/router';
import { LayoutType } from './core/services/layout.service';
import { MsalGuard } from '@azure/msal-angular';
import { RouteWithLayout } from './core/models/routing.model';
import { roleGuard, managerOnlyGuard } from './core/guards/role.guard';
import { portalPermissionGuard } from './core/guards/portal-admin.guard';
import { featureEnabledGuard } from './core/guards/feature-flag.guard';
import { msalRedirectGuard, msalRedirectMatcher } from './core/guards/msal-redirect.guard';

/**
 * Rutas de la aplicación con metadatos de layout
 * Cada ruta puede especificar qué layout debe usar
 */
export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    redirectTo: 'landing'
  },
  {
    // Respuesta de Azure AD (#code=...) al volver del login / refresh de token
    matcher: msalRedirectMatcher,
    canActivate: [msalRedirectGuard],
    children: []
  },
  {
    // loginFailedRoute de MsalGuard: si el login falla se regresa a la landing.
    path: 'login-failed',
    redirectTo: 'landing'
  },
  {
    path: 'landing',
    loadComponent: () => import('./features/landing-page/landing-page').then(m => m.LandingPage),
    data: { layout: 'simple' } as RouteWithLayout
  },
  {
    path: 'home',
    canActivate: [MsalGuard],
    loadComponent: () => import('./features/home-page/home-page.component').then(m => m.HomePageComponent),
    children: [
      {
        path: '',
        pathMatch: 'full',
        loadComponent: () => import('./features/home-page/components/home-dashboard/home-dashboard.component').then(m => m.HomeDashboardComponent)
      },
      {
        path: 'agendar',
        loadComponent: () => import('./features/home-page/components/agendar-vacaciones/agendar-vacaciones.component').then(m => m.AgendarVacacionesComponent)
      },
      {
        // Prima vacacional: sólo consulta (Fase 2). Se conserva la ruta para enlaces viejos.
        path: 'prima',
        redirectTo: '',
        pathMatch: 'full'
      }
    ],
    data: { layout: 'full' } as RouteWithLayout
  },

  {
    path: 'agendar-vacaciones-colab',
    canActivate: [MsalGuard],
    loadComponent: () => import('./features/agendar-vacaciones-colab/agendar-vacaciones-colab').then(m => m.AgendarVacacionesColabPage),
    data: { layout: 'full' } as RouteWithLayout
  },
  {
    path: 'solicitud-vacaciones-colab',
    canActivate: [MsalGuard, roleGuard(['admin'])],
    loadComponent: () => import('./features/solicitud-vacaciones-colab/solicitud-vacaciones-colab').then(m => m.SolicitudVacacionesColabPage),
    data: { layout: 'full' } as RouteWithLayout
  },
  {
    path: 'solicitud-vacaciones-colab-detalle/:workerNumber',
    canActivate: [MsalGuard, roleGuard(['admin'])],
    loadComponent: () => import('./features/solicitud-vacaciones-colab/components/detalle-solicitud/detalle-solicitud.component').then(m => m.DetalleSolicitudComponent),
    data: { layout: 'full' } as RouteWithLayout
  },
  {
    path: 'historial-colaborador',
    canActivate: [MsalGuard, roleGuard(['admin']), managerOnlyGuard],
    loadComponent: () => import('./features/historial-colaborador/historial-colaborador').then(m => m.HistorialColaboradorPage),
    data: { layout: 'full' } as RouteWithLayout
  },
  {
    // RF22 Días adicionales: se oculta/bloquea si Administración de Personal la apagó.
    path: 'agendar-admin',
    canActivate: [MsalGuard, roleGuard(['admin']), managerOnlyGuard, featureEnabledGuard('diasAdicionales')],
    loadComponent: () => import('./features/agendar-admin/agendar-admin').then(m => m.AgendarAdminPage),
    data: { layout: 'full' } as RouteWithLayout
  },
  {
    path: 'permiso-admin-temporal',
    canActivate: [MsalGuard, roleGuard(['admin']), managerOnlyGuard],
    loadComponent: () => import('./features/permiso-admin-temporal/permiso-admin-temporal').then(m => m.PermisoAdminTemporalPage),
    data: { layout: 'full' } as RouteWithLayout
  },
  {
    path: 'estructura-organizacional',
    canActivate: [MsalGuard, roleGuard(['admin']), managerOnlyGuard],
    loadComponent: () => import('./features/estructura-organizacional/estructura-organizacional').then(m => m.EstructuraOrganizacionalPage),
    data: { layout: 'full' } as RouteWithLayout
  },
  // ── Portal de administración (Fase 2). Los permisos vienen de GET /employee/{num} (permisos[]);
  //    el guard solo oculta pantallas, el backend responde 403 de todos modos. ──
  {
    // Reportes con combos Empresa / Dirección / Departamento
    path: 'reportes',
    canActivate: [MsalGuard, portalPermissionGuard('REPORTS_READ')],
    loadComponent: () => import('./features/reportes/reportes').then(m => m.ReportesPage),
    data: { layout: 'full', kind: 'general' } as RouteWithLayout
  },
  {
    // Vacaciones pendientes de bajas (Liquidaciones)
    path: 'vacaciones-pendientes-bajas',
    canActivate: [MsalGuard, portalPermissionGuard('TERMINATIONS_READ')],
    loadComponent: () => import('./features/reportes/reportes').then(m => m.ReportesPage),
    data: { layout: 'full', kind: 'terminations' } as RouteWithLayout
  },
  {
    // Permisos del portal: Liquidaciones y Administración de Personal (solo ADMIN_PERSONAL)
    path: 'permisos-bajas',
    canActivate: [MsalGuard, portalPermissionGuard('TERMINATION_GRANTS_WRITE')],
    loadComponent: () => import('./features/permisos-bajas/permisos-bajas').then(m => m.PermisosBajasPage),
    data: { layout: 'full' } as RouteWithLayout
  },
  {
    // Funcionalidades globales (feature flags, p. ej. RF22 Días adicionales). Solo ADMIN_PERSONAL.
    path: 'configuracion-funcionalidades',
    canActivate: [MsalGuard, portalPermissionGuard('FEATURE_FLAGS_WRITE')],
    loadComponent: () => import('./features/configuracion-funcionalidades/configuracion-funcionalidades').then(m => m.ConfiguracionFuncionalidadesPage),
    data: { layout: 'full' } as RouteWithLayout
  },
  {
    // RF13 Configurar Lineamientos (ver/descargar/subir PDF). Solo Administración de Personal.
    // La opción "Lineamientos" del menú (RF12) descarga el PDF directamente, sin pantalla.
    path: 'configurar-lineamientos',
    canActivate: [MsalGuard, portalPermissionGuard('GUIDELINES_WRITE')],
    loadComponent: () => import('./features/lineamientos/lineamientos').then(m => m.LineamientosPage),
    data: { layout: 'full' } as RouteWithLayout
  },
  {
    // Enlaces viejos a /lineamientos
    path: 'lineamientos',
    redirectTo: 'home',
    pathMatch: 'full'
  }
];
