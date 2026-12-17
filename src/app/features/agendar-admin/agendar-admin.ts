import { Component, inject, signal, effect, untracked, DestroyRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TagModule } from 'primeng/tag';
import { InputTextModule } from 'primeng/inputtext';
import { TextareaModule } from 'primeng/textarea';
import { InputNumberModule } from 'primeng/inputnumber';
import { CheckboxModule } from 'primeng/checkbox';
import { RadioButtonModule } from 'primeng/radiobutton';
import { VacationFilterComponent } from '../../shared/components/solicitudes-filter/solicitudes-filter.component';
import { SolicitudesFilterModel, INITIAL_FILTER, contarFiltros } from '../../shared/components/solicitudes-filter/solicitudes-filter.model';
import { PopupComponent } from '../../shared/components/popup/popup.component';
import { LoadingSpinnerComponent } from '../../shared/components/loading-spinner/loading-spinner.component';

import { VacacionesAdminService } from '../../core/services/vacacionesadmin.service';
import { ToastService } from '../../layouts/components/general/toast.service';
import { Subscription } from 'rxjs';
import { Router } from '@angular/router';
import { esFuncionalidadDeshabilitada, getUserMessage } from '../../core/utils/user-error-message.util';
import { setFuncionalidadLocal } from '../../core/signals/portal-access.signal';
import { PageItem, numerosDePagina, totalPaginas } from '../../core/utils/pagination.util';
import { managerIdEquipo } from '../../core/signals/menu-role.signal';

export interface EmployeeAdminRecord {
  employeeName: string;
  employeeId: string;
  personId: string;
  assignmentId: string;
  assignmentNumber: string;
  legalEntityId: string;
  employeeCategory: string;
  role: string;
  isEmpalmado: boolean;
  avatar: string | null;
  initials?: string;
  colorEmpalmado?: string;
}

@Component({
  selector: 'app-agendar-admin',
  standalone: true,
  imports: [CommonModule, FormsModule, TagModule, InputTextModule, TextareaModule, InputNumberModule, CheckboxModule, RadioButtonModule, PopupComponent, VacationFilterComponent, LoadingSpinnerComponent],
  templateUrl: './agendar-admin.html',
  styleUrl: './agendar-admin.scss'
})
export class AgendarAdminPage {
  private vacacionesService = inject(VacacionesAdminService);
  private toastService = inject(ToastService);
  private router = inject(Router);

  filterPanelOpen = false;
  currentFilters: SolicitudesFilterModel = { ...INITIAL_FILTER };

  get filtrosActivos(): number {
    return contarFiltros(this.currentFilters);
  }

  readonly currentPage = signal(1);
  readonly pageSize = 10;
  readonly totalRecords = signal(0);

  employees = signal<EmployeeAdminRecord[]>([]);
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
    this.fotosSub = this.vacacionesService.cargarFotos(personIds).subscribe(({ personId, url }) => {
      if (!url) return;
      this.employees.update(list => list.map(e => e.personId === personId ? { ...e, avatar: url } : e));
    });
  }

  // Agregar dias extra logic
  agregarDiasVisible = false;
  agregarDiasLoadingMotivos = false;
  agregarDiasGuardando = false;
  selectedEmployeeForDias: EmployeeAdminRecord | null = null;
  diasExtraToAdd = 0;
  motivosList: { id: number; nombre: string }[] = [];
  selectedMotivoId: number | null = null;
  motivoOtroTexto = '';

  readonly MOTIVO_OTRO_ID = 4;

  onAgregarDias(employee: EmployeeAdminRecord) {
    this.selectedEmployeeForDias = employee;
    this.diasExtraToAdd = 0;
    this.selectedMotivoId = null;
    this.motivoOtroTexto = '';
    this.motivosList = [];
    this.agregarDiasVisible = true;

    this.agregarDiasLoadingMotivos = true;
    this.vacacionesService.getCatalogReasons().subscribe({
      next: (res) => {
        this.motivosList = res?.data?.response ?? [];
        this.agregarDiasLoadingMotivos = false;
      },
      error: (err) => {
        this.agregarDiasLoadingMotivos = false;
        this.toastService.show(getUserMessage(err), 'error');
        this.agregarDiasVisible = false;
        this.selectedEmployeeForDias = null;
      }
    });
  }

  AgregarDias() {
    if (!this.selectedEmployeeForDias) return;

    if (this.selectedMotivoId === null) {
      this.toastService.show('Por favor seleccione un motivo', 'warning');
      return;
    }

    if (this.selectedMotivoId === this.MOTIVO_OTRO_ID && !this.motivoOtroTexto.trim()) {
      this.toastService.show('Por favor especifique el motivo', 'warning');
      return;
    }

    if (this.diasExtraToAdd <= 0) {
      this.toastService.show('Por favor ingrese una cantidad de días válida', 'warning');
      return;
    }

    const emp = this.selectedEmployeeForDias;
    const selectedMotivo = this.motivosList.find(m => m.id === this.selectedMotivoId);

    const payload: any = {
      personId:         emp.personId,
      personNumber:     emp.employeeId,
      assignmentNumber: emp.assignmentNumber,
      planName:         'Plan Vacaciones Dias Adicionales',
      value:            this.diasExtraToAdd.toString(),
      idu_motivo:       this.selectedMotivoId,
      des_motivo:       selectedMotivo?.nombre ?? ''
    };

    if (this.selectedMotivoId === this.MOTIVO_OTRO_ID) {
      payload['des_otromotivo'] = this.motivoOtroTexto.trim();
    }

    this.agregarDiasGuardando = true;
    this.vacacionesService.addVacationBalance(payload).subscribe({
      next: (response) => {
        this.agregarDiasGuardando = false;
        const successMsg = response?.message || 'Días adicionales asignados correctamente.';
        this.toastService.show(successMsg, 'success');
        this.agregarDiasVisible = false;
        this.selectedEmployeeForDias = null;
      },
      error: (err) => {
        this.agregarDiasGuardando = false;
        const apiError = err.error?.data?.response?.error;
        const errorCode = Number(apiError?.code);
        if (esFuncionalidadDeshabilitada(err)) {
          // RF22 apagado mientras la pantalla estaba abierta: se oculta la opción y se sale
          this.toastService.show('La asignación de días adicionales está deshabilitada por Administración de Personal.', 'warning');
          this.agregarDiasVisible = false;
          this.selectedEmployeeForDias = null;
          setFuncionalidadLocal('diasAdicionales', false);
          this.router.navigate(['/home']);
        } else if (errorCode === 4007 || errorCode === 4011) {
          // Límite diario: solo se permite una solicitud de días extra por día por colaborador
          this.toastService.show('Solo se permite una solicitud al día', 'warning');
        } else {
          this.toastService.show(getUserMessage(err), 'error');
        }
      }
    });
  }

  onAgregarDiasCancel() {
    this.agregarDiasVisible = false;
    this.selectedEmployeeForDias = null;
  }

  toggleFilterPanel() {
    this.filterPanelOpen = !this.filterPanelOpen;
  }

  onFilterApply(filters: SolicitudesFilterModel) {
    this.currentFilters = filters;
    this.currentPage.set(1);
    this._cargarTeamData();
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
    this.vacacionesService.getTeamData(managerIdToSend, limit, offset, filters).subscribe({
      next: (response) => {
        const team: any[] = response.data?.response || [];
        const currentCount = team.length;
        const currentPage = this.currentPage();

        this.totalRecords.set(
          currentCount === limit
            ? (currentPage + 1) * limit
            : (currentPage - 1) * limit + currentCount
        );

        if (team.length === 0) {
          this.employees.set([]);
          this.isLoading.set(false);
          return;
        }

        // La lista se pinta de inmediato con iniciales; las fotos llegan después.
        const finalTeam: EmployeeAdminRecord[] = team.map((member: any) => {
          const cat: string = member.employeeCategory ?? '';
          return {
            employeeName: member.displayName,
            employeeId: member.workerNumber,
            personId: member.personId,
            assignmentId: member.assignmentId ?? '',
            assignmentNumber: member.assignmentNumber ?? '',
            legalEntityId: member.legalEntityId ?? '',
            employeeCategory: cat,
            role: cat === 'Directivos' ? 'Directivo' : 'Colaborador',
            isEmpalmado: member.tienePendientes,
            colorEmpalmado: member.colorEmpalmado,
            avatar: null,
            initials: this.getInitials(member.displayName)
          } satisfies EmployeeAdminRecord;
        });

        this.employees.set(finalTeam);
        this.isLoading.set(false);
        this._cargarFotos(finalTeam.map(e => e.personId));
      },
      error: (err) => {
        this.isLoading.set(false);
        this.toastService.show(getUserMessage(err), 'error');
      }
    });
  }

  private getInitials(name: string): string {
    if (!name) return '';
    const parts = name.trim().split(/\s+/);
    if (parts.length === 0) return '';
    const first = parts[0].charAt(0);
    let last = '';
    if (parts.length >= 3) {
      last = parts[2].charAt(0);
    } else if (parts.length === 2) {
      last = parts[1].charAt(0);
    }
    return (first + last).toUpperCase();
  }

  // Paginación UI
  get pageNumbers(): PageItem[] {
    return numerosDePagina(this.currentPage(), totalPaginas(this.totalRecords(), this.pageSize));
  }

  goToPage(page: number): void {
    const total = totalPaginas(this.totalRecords(), this.pageSize);
    this.currentPage.set(Math.max(1, Math.min(page, total)));
  }
}
