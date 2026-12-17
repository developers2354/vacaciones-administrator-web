import { CommonModule } from '@angular/common';
import { Component, effect, inject, Injector, computed, signal, HostListener } from '@angular/core';
import { Router, NavigationEnd, RouterLink } from '@angular/router';
import { BreakpointObserver, LayoutModule } from '@angular/cdk/layout';
import { HttpClient } from '@angular/common/http';
import { filter, map, Observable, share, Subscription, of } from 'rxjs';

import { MenuOptionModel } from '../../../core/models/menu.model';
import { createMenuService } from '../../../core/services/menu.service';
import {
  isSidebarOpen,
  closeSidebar,
  clearSidebarSelection,
  appSettings
} from '../../../core/signals';
import { activeView, comoSuplente, currentRole, papelGestion, setActiveView } from '../../../core/signals/menu-role.signal';
import { logout } from '../../../core/services/msal-auth.service';
import { FeatureKey, hasPortalPermission, isFeatureEnabled, PortalPermission } from '../../../core/signals/portal-access.signal';
import { VacacionesAdminService } from '../../../core/services/vacacionesadmin.service';
import { ToastService } from '../general/toast.service';
import { getPortalErrorMessage } from '../../../core/utils/user-error-message.util';
import { saveBlobAs } from '../../../core/utils/file-download.util';

import { SidebarOptionComponent } from './sidebar-option.component';

@Component({
  selector: 'app-sidebar',
  imports: [CommonModule, RouterLink, SidebarOptionComponent, LayoutModule],
  templateUrl: './sidebar.component.html'
})
export class SidebarComponent {

  // Observable para detectar dispositivos móviles (handset)
  // Necesario para el comportamiento responsivo del sidebar
  public isHandset: boolean | null = null;
  /** Mismo corte que las media queries CSS del layout (styles/templates/*.scss). */
  public static readonly MOBILE_QUERY = '(max-width: 47.99em)';
  private readonly handset = signal(false);
  private drawerWasOpen = false;
  public menuData$!: Subscription;
  public visibleSidebar: boolean = false;
  private router = inject(Router);

  /**
   * portal: opción del portal de administración (sin grupo; aparece en ambas vistas).
   *   perm   → solo si el usuario tiene ese permiso (permisos de GET /employee/{num}).
   *   sin perm → para todos (p. ej. Lineamientos, que todos consultan).
   * feature: solo si esa funcionalidad global está prendida (GET /employee/{num} → funcionalidades).
   */
  private readonly _allMenuItems: Array<MenuOptionModel & { group?: string, pos?: 'top' | 'bottom', managerOnly?: boolean, substituteRestricted?: boolean, portal?: boolean, perm?: PortalPermission, feature?: FeatureKey }> = [
    { "name": "Home", "url": "/home", "icon": "home", "group": "vacaciones", "pos": "top" },
    { "name": "Agendadas", "url": "/agendar-vacaciones-colab", "icon": "calendar-success", "group": "vacaciones", "pos": "top" },
    { "name": "Solicitudes", "url": "/solicitud-vacaciones-colab", "icon": "mosaic-view", "group": "lider", "pos": "top" },
    { "name": "Historial", "url": "/historial-colaborador", "icon": "history", "group": "lider", "pos": "top", "substituteRestricted": true },
    // RF3: el jefe ya no agenda por el colaborador; la pantalla queda para "Días adicionales" (RF22)
    // Se oculta si Administración de Personal apagó la funcionalidad (flag DIAS_ADICIONALES)
    { "name": "Días adicionales", "icon": "calendar", "url": "/agendar-admin", "group": "lider", "pos": "top", "substituteRestricted": true, "feature": "diasAdicionales" },
    { "name": "Estructura", "url": "/estructura-organizacional", "icon": "people-group", "group": "lider", "pos": "bottom", "managerOnly": true },
    { "name": "Suplencias", "url": "/permiso-admin-temporal", "icon": "settings", "iconImage": "./icon-suplencias.svg", "group": "lider", "pos": "bottom", "substituteRestricted": true },
    { "name": "Reportes", "url": "/reportes", "icon": "list-view", "pos": "bottom", "portal": true, "perm": "REPORTS_READ" },
    { "name": "Bajas", "url": "/vacaciones-pendientes-bajas", "icon": "employee", "pos": "bottom", "portal": true, "perm": "TERMINATIONS_READ" },
    { "name": "Permisos", "url": "/permisos-bajas", "icon": "user-key", "pos": "bottom", "portal": true, "perm": "TERMINATION_GRANTS_WRITE" },
    // RF13: carga/actualización del PDF, solo Administración de Personal
    { "name": "Configurar Lineamientos", "url": "/configurar-lineamientos", "icon": "config", "pos": "bottom", "portal": true, "perm": "GUIDELINES_WRITE" },
    // Prender/apagar funcionalidades globales (p. ej. RF22 Días adicionales), solo Administración de Personal
    { "name": "Funcionalidades", "url": "/configuracion-funcionalidades", "icon": "flag", "pos": "bottom", "portal": true, "perm": "FEATURE_FLAGS_WRITE" },
    // RF12: para todos; al hacer clic descarga el PDF directamente (no abre página)
    { "name": "Lineamientos", "url": "#lineamientos", "icon": "description", "pos": "bottom", "portal": true, "action": "download-guidelines" }
  ];

  private adminService = inject(VacacionesAdminService);
  private toastService = inject(ToastService);
  private downloadingGuidelines = false;

  /** Opciones del menú que ejecutan una acción en lugar de navegar. */
  public onMenuAction(item: MenuOptionModel): void {
    if (item.action !== 'download-guidelines' || this.downloadingGuidelines) return;
    this.downloadingGuidelines = true;
    this.toastService.show('Descargando lineamientos...', 'info', 2500);
    this.adminService.getGuidelinesPdf().subscribe({
      next: blob => {
        this.downloadingGuidelines = false;
        saveBlobAs(blob, 'Lineamientos.pdf', 'application/pdf');
        closeSidebar();
      },
      error: err => {
        this.downloadingGuidelines = false;
        this.toastService.show(getPortalErrorMessage(err), 'warning');
      }
    });
  }

  public topMenuItems = computed(() => {
    const view = activeView();
    const lider = papelGestion() === 'LIDER';
    const solo = comoSuplente();

    return this._allMenuItems.filter(item => {
      const matchGroup = item.group === view && item.pos === 'top';
      if (!matchGroup) return false;
      if (item.managerOnly && !lider) return false;
      if (item.substituteRestricted && solo) return false;
      if (item.feature && !isFeatureEnabled(item.feature)) return false;
      return true;
    });
  });

  public bottomMenuItems = computed(() => {
    const view = activeView();
    const lider = papelGestion() === 'LIDER';
    const solo = comoSuplente();

    return this._allMenuItems.filter(item => {
      if (item.portal) return item.pos === 'bottom' && (!item.perm || hasPortalPermission(item.perm));
      const matchGroup = item.group === view && item.pos === 'bottom';
      if (!matchGroup) return false;
      if (item.managerOnly && !lider) return false;
      if (item.substituteRestricted && solo) return false;
      if (item.feature && !isFeatureEnabled(item.feature)) return false;
      return true;
    });
  });

  public selectedOptions: { [deep: number]: MenuOptionModel } = {};

  private breakpointObserver = inject(BreakpointObserver);
  private isHandsetSubscription!: Subscription;
  private readonly injector = inject(Injector);

  constructor() {
    this.setupSidebarEffect();
    this.setupBreakpoints();
    this.setupRouteSync();
    this.setupMobileDrawer();
  }

  /** Esc cierra el drawer en móvil. */
  @HostListener('document:keydown.escape')
  public onEscape(): void {
    if (this.handset() && isSidebarOpen()) closeSidebar();
  }

  /**
   * En móvil el sidebar es un drawer modal (guía navigation-drawer, variante
   * "también es sidebar" sin top layer): el resto de la página queda inert,
   * el foco entra al botón Cerrar y al cerrar regresa al botón ☰ del navbar.
   */
  private setupMobileDrawer(): void {
    effect(() => {
      const open = isSidebarOpen() && this.handset();
      const outside = [document.getElementById('main'), document.getElementById('clt-navbar')];
      outside.forEach(el => { if (el) el.inert = open; });

      if (open) {
        this.drawerWasOpen = true;
        // Esperar a que la clase .sidebar-visible haga visible el panel antes de enfocar
        setTimeout(() => document.getElementById('drawer-close')?.focus(), 50);
      } else if (this.drawerWasOpen) {
        this.drawerWasOpen = false;
        document.getElementById('menu-toggle')?.focus();
      }
    });
  }

  ngOnDestroy(): void {
    if (this.isHandsetSubscription) {
      this.isHandsetSubscription.unsubscribe();
    }
  }

  public selectOption(selectedOption: MenuOptionModel, deep: number) {
    this.selectedOptions[deep] = selectedOption;

    // Si la opción no tiene hijos (es una navegación directa), cerramos el sidebar
    if (!selectedOption.children) {
      closeSidebar();
    }
  }

  public closeDrawer(): void {
    closeSidebar();
  }

  public resetSidebar() {
    closeSidebar();
    clearSidebarSelection();
    this.selectedOptions = {};
  }

  public confirmLogout() {
    logout(this.injector);
  }

  private setupSidebarEffect(): void {
    effect(() => {
      const sidebarOpen = isSidebarOpen();
      this.visibleSidebar = sidebarOpen;

      if (!sidebarOpen) {
        // Conserva la opción activa de primer nivel (navegación directa) para que
        // siga resaltada; solo se descartan los submenús abiertos.
        const activa = this.selectedOptions[1];
        this.selectedOptions = activa && !activa.children ? { 1: activa } : {};
      }
    });
  }

  /**
   * Configura la observación de breakpoints para detectar dispositivos móviles
   * Esta lógica es esencial para el comportamiento responsivo del sidebar:
   * - En desktop: sidebar siempre visible cuando está abierto
   * - En móvil: sidebar se oculta automáticamente al seleccionar opciones
   */
  private setupBreakpoints(): void {
    this.isHandsetSubscription = this.breakpointObserver.observe(SidebarComponent.MOBILE_QUERY)
      .pipe(
        map(result => result.matches),
        share()
      )
      .subscribe(val => {
        this.isHandset = val;
        this.handset.set(val);
        // Al pasar a escritorio no debe quedar un drawer abierto ni contenido inert
        if (!val) closeSidebar();
      });
  }

  /**
   * Get logo and company name from app settings signals
   */
  /**
   * Sincroniza la vista del menú basándose en la URL actual
   */
  private setupRouteSync(): void {
    this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
      map(event => event.urlAfterRedirects)
    ).subscribe(url => {
      // En móvil, navegar cierra el drawer
      if (this.handset()) closeSidebar();

      // Determinar la vista activa (Active View)
      if (url.includes('historial-colaborador') ||
        url.includes('agendar-admin') ||
        url.includes('permiso-admin-temporal') ||
        url.includes('estructura-organizacional') ||
        url.includes('solicitud-vacaciones-colab')) {
        if (currentRole() === 'admin') {
          setActiveView('lider');
        }
      } else if (url.includes('home') || url.includes('agendar-vacaciones-colab')) {
        setActiveView('vacaciones');
      }

      // Sincronizar la opción seleccionada en el menú
      const activeOption = this._allMenuItems.find(item => url.includes(item.url));
      if (activeOption) {
        this.selectedOptions[1] = activeOption;
      }
    });
  }

  protected get appLogo(): string {
    return './grupo-coppel-inverted.svg';
  }
  protected get companyName(): string {
    return appSettings()?.companyName || '';
  }

}
