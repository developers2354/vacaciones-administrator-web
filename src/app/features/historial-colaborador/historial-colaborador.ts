import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DialogModule } from 'primeng/dialog';
import { InputTextModule } from 'primeng/inputtext';
import { HistorialRecord, PrimaStatus } from './models/historial-record.model';
import { PrimaDetailEntry, PrimaDetailEstatus } from './models/prima-detail-entry.model';
import { VacationHistoryEntry, VacationRequestStatus } from './models/vacation-history-entry.model';
import { EmployeeHistoryCardComponent } from './components/employee-history-card/employee-history-card.component';
import { VacationFilterComponent } from '../../shared/components/solicitudes-filter/solicitudes-filter.component';
import { SolicitudesFilterModel, INITIAL_FILTER, contarFiltros } from '../../shared/components/solicitudes-filter/solicitudes-filter.model';
import { VacacionesAdminService } from '../../core/services/vacacionesadmin.service';
import { VacacionesService } from '../../core/services/vacaciones.service';
import { ToastService } from '../../layouts/components/general/toast.service';
import { inject, signal, effect, untracked, DestroyRef } from '@angular/core';
import { EstatusTagComponent } from '../../shared/components/estatus-tag/estatus-tag.component';
import { LoadingSpinnerComponent } from '../../shared/components/loading-spinner/loading-spinner.component';
import { PrimaVacacionalService } from '../../core/services/primavacacional.service';
import { forkJoin, of, Observable, Subscription } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { getUserMessage } from '../../core/utils/user-error-message.util';
import { PageItem, numerosDePagina, totalPaginas } from '../../core/utils/pagination.util';
import { managerIdEquipo } from '../../core/signals/menu-role.signal';

@Component({
  selector: 'app-historial-colaborador',
  standalone: true,
  imports: [CommonModule, FormsModule, DialogModule, InputTextModule, EmployeeHistoryCardComponent, VacationFilterComponent, LoadingSpinnerComponent, EstatusTagComponent],
  templateUrl: './historial-colaborador.html',
  styleUrl: './historial-colaborador.scss'
})
export class HistorialColaboradorPage {
  private vacacionesAdminService = inject(VacacionesAdminService);
  private vacacionesService = inject(VacacionesService);
  private toastService = inject(ToastService);
  private primaService = inject(PrimaVacacionalService);

  searchTerm = '';
  filterPanelOpen = false;
  currentFilters: SolicitudesFilterModel = { ...INITIAL_FILTER };

  get filtrosActivos(): number {
    return contarFiltros(this.currentFilters);
  }

  readonly currentPage = signal(1);
  readonly pageSize = 10;
  readonly totalRecords = signal(0);

  records = signal<HistorialRecord[]>([]);
  isLoading = signal(false);

  constructor() {
    effect(() => {
      managerIdEquipo();
      this.currentPage();
      untracked(() => this._cargarTeamData());
    });
    inject(DestroyRef).onDestroy(() => this.fotosSub?.unsubscribe());
  }

  /** Descarga diferida de fotos de la lista actual (se cancela al recargar o salir). */
  private fotosSub?: Subscription;

  private _cargarFotos(personIds: string[]): void {
    this.fotosSub?.unsubscribe();
    this.fotosSub = this.vacacionesAdminService.cargarFotos(personIds).subscribe(({ personId, url }) => {
      if (!url) return;
      this.records.update(list => list.map(r => r.personId === personId ? { ...r, profileImageUrl: url } : r));
    });
  }

  toggleFilterPanel() {
    this.filterPanelOpen = !this.filterPanelOpen;
  }

  onFilterApply(filters: SolicitudesFilterModel) {
    this.currentFilters = filters;
    this.currentPage.set(1);
    this._cargarTeamData();
  }

  get filteredRecords(): HistorialRecord[] {
    if (!this.searchTerm.trim()) return this.records();
    const term = this.searchTerm.toLowerCase();
    return this.records().filter(
      r =>
        r.employeeName.toLowerCase().includes(term) ||
        r.employeeId.toLowerCase().includes(term)
    );
  }

  // ── Modal historial ──────────────────────────────────────────────────────────

  historialModalVisible = false;
  historialLoading = false;
  selectedRecord: HistorialRecord | null = null;
  selectedRecordEntries: VacationHistoryEntry[] = [];

  onVerMas(record: HistorialRecord): void {
    this.selectedRecord = record;
    this.selectedRecordEntries = [];
    this.historialLoading = true;
    this.historialModalVisible = true;

    const managerId = managerIdEquipo();

    this.vacacionesService.getVacationSummary({
      personId: record.personId,
      assignmentId: record.assignmentId ?? '',
      legalEntityId: record.legalEntityId ?? '',
      managerId,
      role: 'EMPLOYEE'
    }).pipe(catchError(() => of(null))).subscribe({
      next: (res: any) => {
        const periodos: any[] = res?.data?.response?.periodos ?? [];
        this.selectedRecordEntries = periodos.map(p => this._mapPeriodo(p));
        this.historialLoading = false;
      }
    });
  }

  closeHistorialModal(): void {
    this.historialModalVisible = false;
    this.historialLoading = false;
    this.selectedRecord = null;
    this.selectedRecordEntries = [];
  }

  private _mapPeriodo(p: any): VacationHistoryEntry {
    const fmt = (dateStr: string): string => {
      if (!dateStr) return '';
      const [y, m, d] = dateStr.split('-');
      const yr = y?.slice(2) ?? y;
      return `${d}/${m}/${yr}`;
    };
    const num = Number(p.num_dias ?? 0);
    return {
      fechaVacaciones: `${fmt(p.fec_ini)} - ${fmt(p.fec_fin)}`,
      diasTomados: `${num} ${num === 1 ? 'Día' : 'Días'}`,
      estatus: (p.nom_estatus ?? '').toLowerCase() as VacationRequestStatus,
      autorizo: p.autorizo ?? '',
      observaciones: p.comments ?? ''
    };
  }

  // ── Modal prima ───────────────────────────────────────────────────────────────

  primaModalVisible = false;
  selectedRecordPrima: HistorialRecord | null = null;
  selectedPrimaEntries: PrimaDetailEntry[] = [];

  closePrimaModal(): void {
    this.primaModalVisible = false;
    this.selectedRecordPrima = null;
    this.selectedPrimaEntries = [];
  }

  getPrimaEstatusLabel(estatus: PrimaDetailEstatus): string {
    const labels: Record<PrimaDetailEstatus, string> = {
      pendiente: 'Pendiente',
      retrasada: 'Retrasada',
      pagada: 'Pagada'
    };
    return labels[estatus] ?? estatus;
  }

  private _cargarTeamData(): void {
    const managerId = managerIdEquipo();

    if (!managerId) return;

    const limit = this.pageSize;
    const offset = (this.currentPage() - 1) * limit;

    const f = this.currentFilters;

    const filters: any = {
      month: f.month ?? undefined,
      year: f.year ?? undefined,
      query: f.nombreEmpleado || undefined
    };

    // Si se selecciona un departamento específico (no -1 y no vacío), agregarlo a los filtros
    if (f.equipos && f.equipos !== '-1') {
      filters.departmentId = f.equipos;
    }

    // Si no hay departamento seleccionado (vacío) o es "-1" (TODOS), enviar managerId
    // En caso contrario, si hay un departamento específico, no enviar managerId
    let managerIdToSend = '';
    if (!f.equipos || f.equipos === '-1') {
      managerIdToSend = managerId;
    }

    this.fotosSub?.unsubscribe();
    this.isLoading.set(true);
    this.vacacionesAdminService.getTeamData(managerIdToSend, limit, offset, filters).subscribe({
      next: (response: any) => {
        const team: any[] = response.data?.response || [];

        const currentCount = team.length;
        const currentPage = this.currentPage();
        this.totalRecords.set(
          currentCount === limit
            ? (currentPage + 1) * limit
            : (currentPage - 1) * limit + currentCount
        );

        if (team.length === 0) {
          this.records.set([]);
          this.isLoading.set(false);
          return;
        }

        const memberRequests: Observable<HistorialRecord>[] = team.map((member: any) => {
          const empNumber = member.workerNumber;
          const personId = member.personId;

          // La foto NO se espera aquí: se carga después, sin bloquear la pantalla.
          return this.primaService.getPrimaVacacional(empNumber).pipe(
            catchError(() => of(null)),
            map((prima: any) => {
              const primaRes = prima?.data?.response;

              const rawFecha = primaRes?.fec_primavacacional;
              const fechaPagoPrima = rawFecha || '---';
              const isAnio0 = primaRes != null && !rawFecha;
              return {
                employeeName: member.displayName,
                employeeId: empNumber,
                personId,
                assignmentId: member.assignmentId,
                legalEntityId: member.legalEntityId,
                employeeCategory: member.employeeCategory ?? 'Trabajadores',
                profileImageUrl: null,
                initials: this._getInitials(member.displayName),
                fechaPagoPrima,
                primaStatus: isAnio0 ? 'anio-cero' : this._computePrimaStatus(fechaPagoPrima)
              } satisfies HistorialRecord;
            })
          );
        });

        forkJoin(memberRequests).subscribe({
          next: (finalTeam) => {
            this.records.set(finalTeam);
            this.isLoading.set(false);
            this._cargarFotos(finalTeam.map(r => r.personId));
          },
          error: (err) => {
            this.isLoading.set(false);
            this.toastService.show(getUserMessage(err), 'error');
          }
        });
      },
      error: (err) => {
        this.isLoading.set(false);
        this.toastService.show(getUserMessage(err), 'error');
      }
    });
  }

  private _computePrimaStatus(fecha: string): PrimaStatus | null {
    if (!fecha || fecha === '---') return null;
    const parts = fecha.split('-');
    if (parts.length !== 3) return null;
    const day = parseInt(parts[0], 10);
    const month = parseInt(parts[1], 10) - 1;
    const year = parseInt(parts[2], 10);
    if (isNaN(day) || isNaN(month) || isNaN(year)) return null;

    let quinStart: Date;
    let quinEnd: Date;
    if (day <= 15) {
      quinStart = new Date(year, month, 1);
      quinEnd = new Date(year, month, 15);
    } else {
      quinStart = new Date(year, month, 16);
      quinEnd = new Date(year, month + 1, 0);
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (today > quinEnd) return 'pagado';
    if (today >= quinStart) return 'proceso';
    return 'pendiente';
  }

  private _getInitials(name: string): string {
    if (!name) return '';
    const parts = name.trim().split(/\s+/);
    const first = parts[0]?.charAt(0) ?? '';
    const last = parts.length >= 3 ? parts[2].charAt(0) : (parts[1]?.charAt(0) ?? '');
    return (first + last).toUpperCase();
  }

  get pageNumbers(): PageItem[] {
    return numerosDePagina(this.currentPage(), totalPaginas(this.totalRecords(), this.pageSize));
  }

  goToPage(page: number): void {
    const total = totalPaginas(this.totalRecords(), this.pageSize);
    this.currentPage.set(Math.max(1, Math.min(page, total)));
  }
}
