import { Component, ElementRef, HostListener, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { appSettings } from '../../../core/signals';
import { toggleSidebar, isSidebarOpen } from '../../../core/signals';
import { ThemeService } from '../../../core/services/theme.service';
import { currentRole, activeView, setActiveView, toggleRole, ActiveView, etiquetaVistaLider, papelGestion, PapelGestion, setPapelGestion, tieneAmbosPapeles } from '../../../core/signals/menu-role.signal';
import { VacacionesService } from '../../../core/services/vacaciones.service';
import { msalProfileSignal } from '../../../core/signals/user-profile/user-profile.signal';
import { empleadoDataSignal } from '../../../core/signals/empleado-data.signal';
import { ToastService } from '../general/toast.service';
import { effect, signal, untracked } from '@angular/core';
import { getUserMessage } from '../../../core/utils/user-error-message.util';

@Component({
  selector: 'app-navbar',
  imports: [CommonModule],
  templateUrl: './navbar.component.html',
  providers: []
})
export class NavbarComponent {

  public expandedSearch = false;
  public expandedNotifications = false;
  public expandedProfile = false;
  public expandedTitleMenu = false;

  // Access to signals
  protected currentRole = currentRole;
  protected activeView = activeView;
  protected readonly theme = inject(ThemeService);
  protected papelGestion = papelGestion;
  protected tieneAmbosPapeles = tieneAmbosPapeles;
  protected etiquetaVistaLider = etiquetaVistaLider;
  public msalProfile = msalProfileSignal;
  public empleadoData = empleadoDataSignal;
  /** Solo emite cuando cambia el valor del personId, no con cada cambio de empleadoData. */
  private personId = computed<string | null>(() => this.empleadoData()?.personId ?? null);

  // Notifications state
  public notificaciones = signal<any[]>([]);
  public isLoadingNotif = signal<boolean>(false);
  public userPhoto = signal<string | null>(null);
  public userInitials = signal<string>('---');

  /**
   * Cantidad de notificaciones sin leer. El indicador de la campana se calcula
   * sobre la marca de lectura y no sobre el total de la lista, para que el
   * contador baje en cuanto el usuario marca las notificaciones como leidas.
   */
  public notificacionesNoLeidas = computed(() => this.notificaciones().filter(n => !n.leida).length);

  private vacacionesService = inject(VacacionesService);
  private toastService = inject(ToastService);
  private elementRef = inject(ElementRef);

  /**
   * Cierra los menus desplegables del navbar cuando el usuario hace clic
   * fuera de la barra. Sin esto el panel de notificaciones permanece abierto
   * hasta volver a presionar el icono de la campana.
   */
  @HostListener('document:click', ['$event'])
  public alHacerClicFuera(event: MouseEvent): void {
    const target = event.target as Node | null;
    if (target && !this.elementRef.nativeElement.contains(target)) {
      this.reset();
    }
  }

  constructor() {
    // Notificaciones: se cargan cuando ya hay sesión (personId). Como personId es un computed,
    // el effect no se vuelve a ejecutar cuando cambian otros campos de
    // empleadoData (p. ej. la fecha de prima) ni cuando llega el perfil MSAL.
    // El backend identifica al usuario por el token.
    effect(() => {
      const personId = this.personId();
      if (personId) {
        untracked(() => this.cargarNotificaciones());
      }
    });

    // Sincronizar datos del empleado (Foto/Nombre) si están disponibles
    effect(() => {
      const profile = this.msalProfile();
      const data = this.empleadoData();

      const source = data || profile;
      if (source) {
        const name = source.name || source.displayName;
        if (name) {
          const names = name.split(' ');
          this.userInitials.set(names.length > 1
            ? `${names[0][0]}${names[1][0]}`.toUpperCase()
            : names[0][0].toUpperCase());
        }

        // Foto (solo disponible en data)
        if (data?.photo) {
          const photoStr = data.photo.startsWith('data:') ? data.photo : `data:image/png;base64,${data.photo}`;
          this.userPhoto.set(photoStr);
        }
      }
    });
  }

  protected get companyName(): string {
    return appSettings()?.companyName || '';
  }
  protected get appLogo(): string {
    return appSettings()?.appLogo || '';
  }
  protected get navbarStyle(): string {
    return appSettings()?.navbarStyle || '';
  }

  /** Estado del drawer móvil para aria-expanded del botón ☰. */
  public readonly menuAbierto = isSidebarOpen;

  public openMenu(): void {
    toggleSidebar();
  }

  public toggleSearch(): void {
    this.reset();
    this.expandedSearch = !this.expandedSearch;
  }
  public toggleNotifications(event: MouseEvent): void {
    event.stopPropagation();
    const currentState = this.expandedNotifications;
    this.reset();
    this.expandedNotifications = !currentState;
  }
  public toggleProfile(): void {
    this.reset();
    this.expandedProfile = !this.expandedProfile;
  }

  public toggleTitleMenu(): void {
    if (this.currentRole() === 'collab') return;
    const isMenuAlreadyOpen = this.expandedTitleMenu;
    this.reset();
    this.expandedTitleMenu = !isMenuAlreadyOpen;
  }

  private router = inject(Router);

  public changeView(view: ActiveView): void {
    setActiveView(view);
    this.reset();

    // Navegación automática al cambiar de vista
    if (view === 'vacaciones') {
      this.router.navigate(['/home']);
    } else if (view === 'lider') {
      this.router.navigate(['/solicitud-vacaciones-colab']);
    }
  }

  /** Gerente que también es suplente: cada papel trabaja con su propio equipo. */
  public changePapel(papel: PapelGestion): void {
    setPapelGestion(papel);
    this.changeView('lider');
  }

  public switchRole(): void {
    toggleRole();
    this.reset();
  }

  public reset() {
    this.expandedSearch = false;
    this.expandedNotifications = false;
    this.expandedProfile = false;
    this.expandedTitleMenu = false;
  }

  public formatIcon = (icon: string) => 'clt icon clt-' + icon;

  private cargarNotificaciones(): void {
    this.isLoadingNotif.set(true);
    this.vacacionesService.getNotificaciones().subscribe({
      next: (response) => {
        const data = Array.isArray(response)
          ? response
          : (response.data?.notifications ?? response.data ?? []);
        this.notificaciones.set(data);
        this.isLoadingNotif.set(false);
      },
      error: (err) => {
        this.isLoadingNotif.set(false);
        this.toastService.show(getUserMessage(err), 'error');
      }
    });
  }

  public marcarLeida(notif: any): void {
    if (notif.leida) return;
    this.vacacionesService.markNotificationsRead(notif.id).subscribe({
      next: () => {
        this.notificaciones.update(list =>
          list.map(n => n.id === notif.id ? { ...n, leida: true } : n)
        );
      },
      error: (err) => {
        this.toastService.show(getUserMessage(err), 'error');
      }
    });
  }

  public marcarTodasLeidas(): void {
    if (!this.empleadoData()?.personId) return;
    this.vacacionesService.markNotificationsRead().subscribe({
      next: () => {
        this.notificaciones.update(list => list.map(n => ({ ...n, leida: true })));
      },
      error: (err) => {
        this.toastService.show(getUserMessage(err), 'error');
      }
    });
  }

  public tipoConfig(tipo: string): { color: string; icon: string } {
    switch (tipo) {
      case 'VACACION_APROBADA':  return { color: 'var(--app-success-fg)', icon: 'clt-check-circle' };
      case 'VACACION_RECHAZADA': return { color: 'var(--app-danger-fg)', icon: 'clt-close-circle' };
      case 'ACCION_FALLIDA':     return { color: 'var(--app-warning-fg)', icon: 'clt-alert' };
      default:                   return { color: 'var(--app-text-muted)', icon: 'clt-notifications' };
    }
  }

}
