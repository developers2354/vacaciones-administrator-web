import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { VacacionesAdminService } from '../../core/services/vacacionesadmin.service';
import { FeatureFlag } from '../../core/models/portal.model';
import { FeatureKey, setFuncionalidadLocal } from '../../core/signals/portal-access.signal';
import { ToastService } from '../../layouts/components/general/toast.service';
import { getPortalErrorMessage } from '../../core/utils/user-error-message.util';
import { LoadingSpinnerComponent } from '../../shared/components/loading-spinner/loading-spinner.component';
import { PopupComponent } from '../../shared/components/popup/popup.component';

/** Textos de las funcionalidades conocidas; las demás se muestran con su descripción de BD. */
const CATALOGO: Record<string, { titulo: string; detalle: string; alApagar: string }> = {
  DIAS_ADICIONALES: {
    titulo: 'Días adicionales (RF22)',
    detalle: 'Permite a los jefes asignar días adicionales de vacaciones a sus colaboradores desde el portal y Colaborapp.',
    alApagar: 'Los jefes dejarán de ver la opción "Días adicionales" y cualquier asignación será rechazada, también desde Colaborapp.'
  }
};

/** DIAS_ADICIONALES → diasAdicionales (misma conversión que hace el backend en GET /employee). */
function claveToFeatureKey(clave: string): FeatureKey {
  return clave.toLowerCase().replace(/_([a-z0-9])/g, (_, c: string) => c.toUpperCase()) as FeatureKey;
}

/**
 * Funcionalidades globales del portal (feature flags). Solo ADMIN_PERSONAL (FEATURE_FLAGS_WRITE).
 * Prender/apagar aplica a todos los usuarios: la web oculta la opción y el backend rechaza
 * la operación (409/4016). Cada cambio guarda quién y cuándo, con historial en BD.
 */
@Component({
  selector: 'app-configuracion-funcionalidades',
  standalone: true,
  imports: [CommonModule, LoadingSpinnerComponent, PopupComponent],
  templateUrl: './configuracion-funcionalidades.html',
  styleUrl: './configuracion-funcionalidades.scss'
})
export class ConfiguracionFuncionalidadesPage implements OnInit {
  private adminService = inject(VacacionesAdminService);
  private toastService = inject(ToastService);

  public flags = signal<FeatureFlag[]>([]);
  public loading = signal(false);
  public savingClave = signal<string | null>(null);
  /** Funcionalidad que se va a apagar (pide confirmación). */
  public toDisable = signal<FeatureFlag | null>(null);

  ngOnInit(): void {
    this.cargar();
  }

  public cargar(): void {
    this.loading.set(true);
    this.adminService.getFeatureFlags().subscribe({
      next: list => {
        this.flags.set(list);
        this.loading.set(false);
      },
      error: err => {
        this.loading.set(false);
        this.toastService.show(getPortalErrorMessage(err), 'error');
      }
    });
  }

  public titulo(f: FeatureFlag): string {
    return CATALOGO[f.clave]?.titulo ?? f.clave;
  }

  public detalle(f: FeatureFlag): string {
    return CATALOGO[f.clave]?.detalle ?? f.descripcion ?? '';
  }

  public alApagar(f: FeatureFlag | null): string {
    if (!f) return '';
    return CATALOGO[f.clave]?.alApagar ?? 'La funcionalidad dejará de estar disponible para todos los usuarios.';
  }

  /** Clic en el interruptor: apagar pide confirmación; prender se guarda directo. */
  public alternar(f: FeatureFlag): void {
    if (this.savingClave()) return;
    if (f.habilitado) {
      this.toDisable.set(f);
    } else {
      this.guardar(f, true);
    }
  }

  public cancelarApagar(): void {
    this.toDisable.set(null);
  }

  public confirmarApagar(): void {
    const f = this.toDisable();
    if (!f) return;
    this.toDisable.set(null);
    this.guardar(f, false);
  }

  private guardar(f: FeatureFlag, habilitado: boolean): void {
    this.savingClave.set(f.clave);
    this.adminService.putFeatureFlag(f.clave, habilitado).subscribe({
      next: actualizado => {
        this.savingClave.set(null);
        const nuevo: FeatureFlag = actualizado?.clave ? actualizado : { ...f, habilitado };
        this.flags.update(list => list.map(x => x.clave === f.clave ? nuevo : x));
        // El menú del propio administrador cambia sin recargar
        setFuncionalidadLocal(claveToFeatureKey(f.clave), nuevo.habilitado);
        this.toastService.show(
          `${this.titulo(f)} ${nuevo.habilitado ? 'habilitada' : 'deshabilitada'}.`,
          nuevo.habilitado ? 'success' : 'warning'
        );
      },
      error: err => {
        this.savingClave.set(null);
        this.toastService.show(getPortalErrorMessage(err), 'error');
        this.cargar();
      }
    });
  }

  /** Fecha y hora legibles a partir del timestamp del backend. */
  public formatDate(value: string | null): string {
    if (!value) return '';
    const date = new Date(value);
    if (isNaN(date.getTime())) return String(value);
    return date.toLocaleString('es-MX', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  }
}
