import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { InputTextModule } from 'primeng/inputtext';
import { Subject, of } from 'rxjs';
import { catchError, debounceTime, map, switchMap, tap } from 'rxjs/operators';
import { VacacionesAdminService } from '../../core/services/vacacionesadmin.service';
import { PortalPermissionRecord, PortalRol, PortalWorkerLookup } from '../../core/models/portal.model';
import { empleadoDataSignal } from '../../core/signals/empleado-data.signal';
import { PortalPermission } from '../../core/signals/portal-access.signal';
import { ToastService } from '../../layouts/components/general/toast.service';
import { getPortalErrorMessage } from '../../core/utils/user-error-message.util';
import { LoadingSpinnerComponent } from '../../shared/components/loading-spinner/loading-spinner.component';
import { PopupComponent } from '../../shared/components/popup/popup.component';

/** Tiempo de espera tras la última tecla antes de buscar en Oracle. */
const LOOKUP_DEBOUNCE_MS = 500;

/** Estado de la búsqueda del colaborador en Oracle. */
type LookupState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'found'; worker: PortalWorkerLookup }
  | { status: 'not-found' }
  | { status: 'error'; message: string };

/** Tarjeta del selector de rol: qué es y qué accesos incluye. */
interface RolOption {
  value: PortalRol;
  label: string;
  resumen: string;
  badge?: string;
  incluye: string[];
}

/** Etiqueta corta de cada permiso efectivo (columna "Accesos" de la tabla). */
const ETIQUETA_PERMISO: Record<PortalPermission, string> = {
  TERMINATIONS_READ: 'Reporte de bajas',
  REPORTS_READ: 'Reportes',
  GUIDELINES_WRITE: 'Lineamientos',
  TERMINATION_GRANTS_WRITE: 'Permisos',
  FEATURE_FLAGS_WRITE: 'Funcionalidades'
};

/** Orden en que se muestran los accesos. */
const ORDEN_PERMISOS: PortalPermission[] = ['TERMINATIONS_READ', 'REPORTS_READ', 'GUIDELINES_WRITE', 'TERMINATION_GRANTS_WRITE', 'FEATURE_FLAGS_WRITE'];

/**
 * Permisos del portal. Solo ADMIN_PERSONAL (TERMINATION_GRANTS_WRITE).
 * Da o quita a un colaborador el rol LIQUIDACIONES (reporte "Vacaciones pendientes de bajas")
 * o ADMIN_PERSONAL (administración completa del portal).
 * Al teclear el número se busca al colaborador en Oracle y se muestra su nombre; el backend
 * vuelve a resolverlo en Oracle al guardar, toma "otorgado por" del token, rechaza cambios
 * sobre uno mismo y no permite dejar el portal sin administradores (409/4015).
 */
@Component({
  selector: 'app-permisos-bajas',
  standalone: true,
  imports: [CommonModule, FormsModule, InputTextModule, LoadingSpinnerComponent, PopupComponent],
  templateUrl: './permisos-bajas.html',
  styleUrl: './permisos-bajas.scss'
})
export class PermisosBajasPage implements OnInit {
  private adminService = inject(VacacionesAdminService);
  private toastService = inject(ToastService);
  private destroyRef = inject(DestroyRef);

  // ── Formulario ──
  public employeeNumber = '';
  public rol: PortalRol = 'LIQUIDACIONES';

  /**
   * Un colaborador tiene un solo rol. Administrador de personal ya incluye todo lo de
   * Liquidaciones (el reporte de bajas), por eso no hace falta asignar ambos.
   */
  public readonly rolOptions: RolOption[] = [
    {
      value: 'LIQUIDACIONES',
      label: 'Liquidaciones',
      resumen: 'Para el equipo de Liquidaciones.',
      incluye: ['Reporte "Vacaciones pendientes de bajas" (consultar y exportar)']
    },
    {
      value: 'ADMIN_PERSONAL',
      label: 'Administrador de personal',
      resumen: 'Administración completa del portal.',
      badge: 'Incluye Liquidaciones',
      incluye: [
        'Reporte de bajas',
        'Reportes generales',
        'Configurar lineamientos',
        'Dar y quitar permisos del portal',
        'Prender o apagar funcionalidades (p. ej. Días adicionales)'
      ]
    }
  ];

  // ── Estado ──
  public records = signal<PortalPermissionRecord[]>([]);
  public loading = signal(false);
  public saving = signal(false);
  public toRemove = signal<PortalPermissionRecord | null>(null);
  public removing = signal(false);
  public lookup = signal<LookupState>({ status: 'idle' });

  public readonly myNumber = computed(() => String(empleadoDataSignal()?.numEmpleadoSesion ?? ''));
  public readonly foundWorker = computed(() => {
    const l = this.lookup();
    return l.status === 'found' ? l.worker : null;
  });

  private readonly numberInput$ = new Subject<string>();

  ngOnInit(): void {
    this.setupLookup();
    this.cargar();
  }

  /** Mensaje de validación del formulario; null si es válido. */
  public get validationMessage(): string | null {
    const num = this.employeeNumber.trim();
    if (!num) return 'Indica el número del colaborador.';
    if (!/^\d{1,50}$/.test(num)) return 'El número del colaborador debe ser numérico.';
    if (num === this.myNumber()) return 'No puedes modificar tus propios permisos.';
    const l = this.lookup();
    if (l.status === 'loading') return 'Buscando al colaborador...';
    if (l.status === 'not-found') return 'Colaborador no encontrado.';
    if (l.status === 'error') return l.message;
    if (l.status !== 'found' || l.worker.numEmpleado !== num) return 'Espera a que se encuentre al colaborador.';
    return null;
  }

  public onNumberChange(value: string): void {
    this.numberInput$.next((value ?? '').trim());
  }

  /** Búsqueda en Oracle con debounce; switchMap descarta respuestas de números ya cambiados. */
  private setupLookup(): void {
    this.numberInput$.pipe(
      tap(num => {
        // Mientras se teclea: estado "buscando" solo si el número ya es consultable
        const consultable = /^\d{1,50}$/.test(num) && num !== this.myNumber();
        this.lookup.set(consultable ? { status: 'loading' } : { status: 'idle' });
      }),
      debounceTime(LOOKUP_DEBOUNCE_MS),
      switchMap(num => {
        if (!/^\d{1,50}$/.test(num) || num === this.myNumber()) {
          return of<LookupState>({ status: 'idle' });
        }
        return this.adminService.lookupPortalWorker(num).pipe(
          map(worker => worker?.numEmpleado
            ? { status: 'found', worker } as LookupState
            : { status: 'not-found' } as LookupState),
          catchError(err => of<LookupState>(err?.status === 404
            ? { status: 'not-found' }
            : { status: 'error', message: getPortalErrorMessage(err) }))
        );
      }),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe(state => {
      this.lookup.set(state);
      if (state.status === 'found') this.precargarPermiso();
    });
  }

  /** Si el colaborador ya tiene permiso, precarga su rol actual. */
  private precargarPermiso(): void {
    const rol = this.rolActual();
    if (rol) this.rol = rol;
  }

  /** Registro activo del colaborador encontrado (de la tabla), si existe. */
  private registroActual(): PortalPermissionRecord | undefined {
    const w = this.foundWorker();
    return w ? this.records().find(r => r.numEmpleado === w.numEmpleado) : undefined;
  }

  /** Rol que ya tiene el colaborador encontrado; null si no tiene acceso. */
  public rolActual(): PortalRol | null {
    const rol = this.registroActual()?.rol ?? this.foundWorker()?.permisoActual?.rol;
    return rol === 'LIQUIDACIONES' || rol === 'ADMIN_PERSONAL' ? rol : null;
  }

  /** Tiene registro pero ningún acceso efectivo (Liquidaciones antiguo sin reporte de bajas). */
  public tieneRegistroSinAcceso(): boolean {
    const r = this.registroActual();
    return !!r && this.accesosDe(r).length === 0;
  }

  /** Qué pasará al guardar, para el resumen previo. */
  public get accionGuardar(): 'alta' | 'cambio' | 'sin-cambio' | 'reparar' {
    const actual = this.rolActual();
    if (!actual) return 'alta';
    if (actual !== this.rol) return 'cambio';
    return this.tieneRegistroSinAcceso() ? 'reparar' : 'sin-cambio';
  }

  public get textoBotonGuardar(): string {
    switch (this.accionGuardar) {
      case 'cambio': return 'Cambiar rol';
      case 'reparar': return 'Dar acceso';
      case 'sin-cambio': return 'Sin cambios';
      default: return 'Dar acceso';
    }
  }

  /** Accesos efectivos de un registro, en etiquetas cortas y en orden fijo. */
  public accesosDe(record: PortalPermissionRecord): string[] {
    const permisos = Array.isArray(record.permisos) ? record.permisos : [];
    return ORDEN_PERMISOS.filter(p => permisos.includes(p)).map(p => ETIQUETA_PERMISO[p]);
  }

  public cargar(): void {
    this.loading.set(true);
    this.adminService.getPortalPermissions().subscribe({
      next: list => {
        this.records.set(list);
        this.loading.set(false);
      },
      error: err => {
        this.loading.set(false);
        this.toastService.show(getPortalErrorMessage(err), 'error');
      }
    });
  }

  public guardar(): void {
    if (this.validationMessage || this.saving() || this.accionGuardar === 'sin-cambio') return;
    const num = this.employeeNumber.trim();
    const nombre = this.foundWorker()?.nombre || num;
    this.saving.set(true);
    // Ambos roles incluyen el reporte de bajas (sin él, Liquidaciones no tendría ningún acceso)
    this.adminService.putPortalPermission(num, {
      rol: this.rol,
      puedeVerBajas: true
    }).subscribe({
      next: () => {
        this.saving.set(false);
        this.toastService.show(`Acceso guardado para ${nombre}.`, 'success');
        this.limpiar();
        this.cargar();
      },
      error: err => {
        this.saving.set(false);
        this.toastService.show(getPortalErrorMessage(err), 'error');
      }
    });
  }

  /** Carga un registro existente en el formulario para cambiar su acceso. */
  public editar(record: PortalPermissionRecord): void {
    this.employeeNumber = record.numEmpleado;
    this.rol = record.rol === 'ADMIN_PERSONAL' ? 'ADMIN_PERSONAL' : 'LIQUIDACIONES';
    this.onNumberChange(record.numEmpleado);
  }

  public limpiar(): void {
    this.employeeNumber = '';
    this.rol = 'LIQUIDACIONES';
    this.onNumberChange('');
  }

  public esPropio(record: PortalPermissionRecord): boolean {
    return record.numEmpleado === this.myNumber();
  }

  public rolLabel(rol: string): string {
    return rol === 'ADMIN_PERSONAL' ? 'Administrador de personal' : 'Liquidaciones';
  }

  public pedirQuitar(record: PortalPermissionRecord): void {
    this.toRemove.set(record);
  }

  public cancelarQuitar(): void {
    this.toRemove.set(null);
  }

  public confirmarQuitar(): void {
    const record = this.toRemove();
    if (!record || this.removing()) return;
    this.removing.set(true);
    this.adminService.deletePortalPermission(record.numEmpleado).subscribe({
      next: () => {
        this.removing.set(false);
        this.toRemove.set(null);
        this.toastService.show(`Se quitó el acceso al colaborador ${record.numEmpleado}.`, 'success');
        this.cargar();
      },
      error: err => {
        this.removing.set(false);
        this.toRemove.set(null);
        this.toastService.show(getPortalErrorMessage(err), 'error');
        this.cargar();
      }
    });
  }

  /** Fecha legible (dd/mm/aaaa) a partir del timestamp del backend. */
  public formatDate(value: string | null): string {
    if (!value) return '';
    const date = new Date(value);
    if (isNaN(date.getTime())) return String(value);
    return date.toLocaleDateString('es-MX', { day: '2-digit', month: '2-digit', year: 'numeric' });
  }
}
