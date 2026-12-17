import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { TooltipModule } from 'primeng/tooltip';
import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { ConfirmationService, MessageService } from 'primeng/api';
import { ButtonModule } from 'primeng/button';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { TableModule } from 'primeng/table';
import { EstatusTagComponent } from '../../shared/components/estatus-tag/estatus-tag.component';
import { DialogService, DynamicDialogRef } from 'primeng/dynamicdialog';
import { VacacionesService } from '../../core/services/vacaciones.service';
import { ToastService } from '../../layouts/components/general/toast.service';
import { empleadoDataSignal } from '../../core/signals/empleado-data.signal';
import { ReagendarModalComponent } from './components/reagendar-modal/reagendar-modal.component';
import { LoadingSpinnerComponent } from '../../shared/components/loading-spinner/loading-spinner.component';
import { getUserMessage } from '../../core/utils/user-error-message.util';
import { USER_MESSAGES } from '../../core/constants/user-messages.constants';
import { numerosDePagina, totalPaginas } from '../../core/utils/pagination.util';

@Component({
  selector: 'app-agendar-vacaciones-colab',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    TooltipModule,
    TableModule,
    ButtonModule,
    EstatusTagComponent,
    ConfirmDialogModule,
    LoadingSpinnerComponent
  ],
  providers: [ConfirmationService, MessageService],
  templateUrl: './agendar-vacaciones-colab.html',
  styleUrl: './agendar-vacaciones-colab.scss'
})
export class AgendarVacacionesColabPage {

  private vacacionesService = inject(VacacionesService);
  private toastService = inject(ToastService);
  private confirmationService = inject(ConfirmationService);
  private dialogService = inject(DialogService);

  public requests = signal<any[]>([]);
  public isLoading = signal(false);
  private ref: DynamicDialogRef | undefined | null;

  // El summary no pagina en el API (trae periodos y contadores juntos): se pagina en cliente.
  readonly pageSize = 10;
  readonly currentPage = signal(1);
  readonly totalPages = computed(() => totalPaginas(this.requests().length, this.pageSize));
  readonly pageNumbers = computed(() => numerosDePagina(this.currentPage(), this.totalPages()));
  readonly pagedRequests = computed(() => {
    const start = (this.currentPage() - 1) * this.pageSize;
    return this.requests().slice(start, start + this.pageSize);
  });

  goToPage(page: number): void {
    this.currentPage.set(Math.max(1, Math.min(page, this.totalPages())));
  }

  /** Carga en cuanto el perfil está disponible (al abrir la URL directo llega después del init). */
  private readonly personId = computed<string | null>(() => empleadoDataSignal()?.personId ?? null);

  constructor() {
    effect(() => {
      if (this.personId()) untracked(() => this._cargarVacaciones());
    });
  }

  private _cargarVacaciones(): void {
    const profile = empleadoDataSignal();
    if (!profile?.personId) return;

    const personId    = profile.personId;
    const assignmentId = profile.assignmentId ?? '';
    const legalEntityId = profile.legalEntityId ?? '';

    this.isLoading.set(true);
    this.vacacionesService.getVacationSummary({
      personId,
      assignmentId,
      legalEntityId,
      managerId: personId,
      role: 'EMPLOYEE'
    }).subscribe({
      next: (response) => {
        this.requests.set(this._ordenarPeriodosDescendente(response?.data?.response?.periodos ?? []));
        this.goToPage(this.currentPage());
        this.isLoading.set(false);
      },
      error: (err) => {
        this.isLoading.set(false);
        this.toastService.show(getUserMessage(err), 'error');
      }
    });
  }

  /**
   * Ordena los periodos de vacaciones de forma descendente por fecha de inicio,
   * para mostrar primero las fechas mas recientes o futuras.
   * Las fechas llegan del API en formato YYYY-MM-DD, donde el orden alfabetico
   * coincide con el cronologico, por lo que se comparan como texto y se evitan
   * conversiones a Date que podrian desfasar el dia por zona horaria.
   */
  private _ordenarPeriodosDescendente(periodos: any[]): any[] {
    return [...periodos].sort((a, b) => (b?.fec_ini ?? '').localeCompare(a?.fec_ini ?? ''));
  }

  public isDatePast(dateStr: string): boolean {
    if (!dateStr) return true;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const [y, m, d] = dateStr.split('-').map(Number);
    const date = new Date(y, m - 1, d);
    return date < today;
  }

  /**
   * Indica si el estatus permite acciones (reagendar/cancelar).
   * Solo las fechas en estatus "Pendiente" pueden modificarse o cancelarse.
   */
  public isAccionable(status: string): boolean {
    return status?.toLowerCase() === 'pendiente';
  }

  public openReagendarModal(request: any): void {
    if (this.isDatePast(request.fec_ini)) {
      this.toastService.show(USER_MESSAGES.FECHAS_PASADAS, 'warning');
      return;
    }
    if (!this.isAccionable(request.nom_estatus)) return;
    this.ref = this.dialogService.open(ReagendarModalComponent, {
      width: '900px',
      contentStyle: { 'overflow': 'auto', 'padding': '0' },
      baseZIndex: 10000,
      // El componente trae su propia cabecera navy; se oculta la de PrimeNG para no duplicarla
      showHeader: false,
      data: {
        absenceId: request.idu_folio,
        absenceType: request.absenceType ?? '',
        // Se envia el tipo del periodo para que el modal pueda deducir que se
        // trata de medio dia aunque el detalle no traiga el arreglo de dias.
        // Sin este dato maxDays podria resolver 0 y bloquear todo el calendario.
        dayType: request.tipo ?? ''
      },
      closable: false
    });

    this.ref?.onClose.subscribe((result: any) => {
      if (result?.success) {
        this._cargarVacaciones();
      }
    });
  }

  deleteRequest(request: any): void {
    if (this.isDatePast(request.fec_ini)) {
      this.toastService.show(USER_MESSAGES.FECHAS_PASADAS, 'warning');
      return;
    }
    if (!this.isAccionable(request.nom_estatus)) return;

    this.confirmationService.confirm({
      message: '¿Estás seguro de que deseas cancelar esta fecha agendada?',
      header: 'Confirmar cancelación',
      acceptLabel: 'Sí, cancelar',
      rejectLabel: 'No',
      // Estilos unificados de modales (styles/primeng-overrides.scss): acción destructiva en rojo
      acceptButtonStyleClass: 'confirm-danger',
      accept: () => {
        this.isLoading.set(true);
        this.vacacionesService.cancelVacation(request.idu_folio).subscribe({
          next: (response) => {
            const message = response?.message || 'Operación realizada correctamente.';
            this.toastService.show(message, 'success');
            this._cargarVacaciones();
          },
          error: (err) => {
            this.isLoading.set(false);
            this.toastService.show(getUserMessage(err), 'error');
          }
        });
      }
    });
  }
}
