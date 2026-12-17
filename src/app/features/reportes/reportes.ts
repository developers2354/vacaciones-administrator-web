import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { SelectModule } from 'primeng/select';
import { DatePickerModule } from 'primeng/datepicker';
import { InputTextModule } from 'primeng/inputtext';
import { VacacionesAdminService } from '../../core/services/vacacionesadmin.service';
import { CatalogItem } from '../../core/models/catalog.model';
import {
  ExportFormat, GENERAL_COLUMNS, ReportColumn, ReportKind, ReportPage, TERMINATION_COLUMNS
} from '../../core/models/report.model';
import { ToastService } from '../../layouts/components/general/toast.service';
import { getPortalErrorMessage, getUserMessage } from '../../core/utils/user-error-message.util';
import { downloadReportFile } from '../../core/utils/csv-export.util';
import { LoadingSpinnerComponent } from '../../shared/components/loading-spinner/loading-spinner.component';

const PAGE_SIZE = 100;

/**
 * Reportes del portal de administración (Fase 2). Un solo componente para:
 *  - general (ruta /reportes): fecha de corte + Empresa → Dirección → Departamento.
 *  - terminations (ruta /vacaciones-pendientes-bajas): número del colaborador o rango de fechas de baja.
 * Pantalla paginada de 100 filas con "hasMore"; "Exportar CSV" descarga el reporte completo
 * desde /reports/{kind}/export (archivo generado por BI Publisher).
 */
@Component({
  selector: 'app-reportes',
  standalone: true,
  imports: [CommonModule, FormsModule, SelectModule, DatePickerModule, InputTextModule, LoadingSpinnerComponent],
  templateUrl: './reportes.html',
  styleUrl: './reportes.scss'
})
export class ReportesPage implements OnInit {
  private adminService = inject(VacacionesAdminService);
  private toastService = inject(ToastService);

  public readonly kind: ReportKind = (inject(ActivatedRoute).snapshot.data['kind'] as ReportKind) ?? 'general';
  public readonly isGeneral = this.kind === 'general';
  public readonly title = this.isGeneral ? 'Reportes de vacaciones' : 'Vacaciones pendientes de bajas';
  public readonly columns: ReportColumn[] = this.isGeneral ? GENERAL_COLUMNS : TERMINATION_COLUMNS;
  public readonly today = this.todayMexico();

  // ── Filtros: reporte general ──
  public cutDate: Date | null = this.today;
  public companies = signal<CatalogItem[]>([]);
  public directions = signal<CatalogItem[]>([]);
  public departments = signal<CatalogItem[]>([]);
  public loadingCompanies = signal(false);
  public loadingDirections = signal(false);
  public loadingDepartments = signal(false);
  public companyId: string | null = null;
  public directionId: string | null = null;
  public departmentId: string | null = null;

  // ── Filtros: reporte de bajas ──
  public employeeNumber = '';
  public startDate: Date | null = null;
  public endDate: Date | null = null;

  // ── Resultado ──
  public page = signal<ReportPage | null>(null);
  public pageIndex = signal(0);
  public searching = signal(false);
  /** Densidad de la tabla: filas compactas para revisar más registros por pantalla. */
  public compacta = signal(false);
  public exporting = signal(false);

  /** Descarta respuestas de catálogos/consultas que llegan después de cambiar filtros. */
  private directionsVersion = 0;
  private departmentsVersion = 0;
  private searchVersion = 0;

  ngOnInit(): void {
    if (!this.isGeneral) return;
    this.loadingCompanies.set(true);
    this.adminService.getLegalEmployers().subscribe({
      next: items => {
        this.companies.set(items);
        this.loadingCompanies.set(false);
      },
      error: err => {
        this.loadingCompanies.set(false);
        this.toastService.show(getUserMessage(err), 'error');
      }
    });
  }

  // ── Cascada Empresa → Dirección → Departamento ──

  public onCompanyChange(): void {
    this.directionId = null;
    this.departmentId = null;
    this.directions.set([]);
    this.departments.set([]);
    this.departmentsVersion++;
    this.onFiltersChange();
    if (!this.companyId) return;

    const version = ++this.directionsVersion;
    this.loadingDirections.set(true);
    this.adminService.getDirections(this.companyId).subscribe({
      next: items => {
        if (version !== this.directionsVersion) return;
        this.directions.set(items);
        this.loadingDirections.set(false);
      },
      error: err => {
        if (version !== this.directionsVersion) return;
        this.loadingDirections.set(false);
        this.toastService.show(getUserMessage(err), 'error');
      }
    });
  }

  public onDirectionChange(): void {
    this.departmentId = null;
    this.departments.set([]);
    this.onFiltersChange();
    if (!this.companyId || !this.directionId) return;

    const version = ++this.departmentsVersion;
    this.loadingDepartments.set(true);
    this.adminService.getCatalogDepartments(this.companyId, this.directionId).subscribe({
      next: items => {
        if (version !== this.departmentsVersion) return;
        this.departments.set(items);
        this.loadingDepartments.set(false);
      },
      error: err => {
        if (version !== this.departmentsVersion) return;
        this.loadingDepartments.set(false);
        this.toastService.show(getUserMessage(err), 'error');
      }
    });
  }

  /** Cualquier cambio de filtro invalida el resultado mostrado. */
  public onFiltersChange(): void {
    this.searchVersion++;
    this.page.set(null);
    this.pageIndex.set(0);
    this.searching.set(false);
  }

  // ── Validación ──

  /** Mensaje de validación de los filtros; null si son válidos. */
  public get validationMessage(): string | null {
    if (this.isGeneral) {
      if (!this.cutDate) return 'Selecciona la fecha de corte.';
      if (this.cutDate > this.today) return 'La fecha de corte no puede ser posterior a hoy.';
      return null;
    }
    const employee = this.employeeNumber.trim();
    const hasDates = !!this.startDate || !!this.endDate;
    if (!employee && !hasDates) return 'Indica el número del colaborador o un rango de fechas de baja.';
    if (employee && hasDates) return 'Filtra por número del colaborador o por fechas, no por ambos.';
    if (employee && !/^\d+$/.test(employee)) return 'El número del colaborador debe ser numérico.';
    if (this.startDate && this.endDate && this.startDate > this.endDate) return 'La fecha inicial no puede ser posterior a la fecha final.';
    return null;
  }

  // ── Consulta ──

  public consultar(index = 0): void {
    if (this.validationMessage || this.searching()) return;
    const version = ++this.searchVersion;
    this.searching.set(true);
    this.adminService.getReport(this.kind, { ...this.filters(), limit: PAGE_SIZE, offset: index * PAGE_SIZE }).subscribe({
      next: page => {
        if (version !== this.searchVersion) return;
        this.page.set(page);
        this.pageIndex.set(index);
        this.searching.set(false);
      },
      error: err => {
        if (version !== this.searchVersion) return;
        this.searching.set(false);
        this.toastService.show(getUserMessage(err), 'error');
      }
    });
  }

  /** Descarga el reporte completo (sin paginar) como CSV o Excel y lo guarda en el equipo. */
  public exportar(format: ExportFormat): void {
    if (this.validationMessage || this.exporting()) return;
    this.exporting.set(true);
    this.adminService.exportReport(this.kind, this.filters(), format).subscribe({
      next: async blob => {
        try {
          if (blob.size === 0) {
            this.toastService.show('No hay registros para exportar con los filtros seleccionados', 'warning');
            return;
          }
          const baseName = this.isGeneral ? `Vacaciones_${this.formatDate(this.cutDate)}` : 'Vacaciones_Pendientes_Bajas';
          await downloadReportFile(`${baseName}.${format}`, blob, format);
        } finally {
          this.exporting.set(false);
        }
      },
      error: err => {
        this.exporting.set(false);
        // 504: el reporte tardó demasiado; 400 (4001): p. ej. demasiados registros para Excel (mensaje del backend).
        const message = err?.status === 504
          ? 'El reporte tardó demasiado en generarse. Filtra por dirección o departamento e intenta de nuevo.'
          : getPortalErrorMessage(err);
        this.toastService.show(message, 'error');
      }
    });
  }

  public limpiar(): void {
    if (this.isGeneral) {
      this.cutDate = this.today;
      this.companyId = null;
      this.onCompanyChange();
    } else {
      this.employeeNumber = '';
      this.startDate = null;
      this.endDate = null;
      this.onFiltersChange();
    }
  }

  // ── Helpers ──

  private filters(): Record<string, string | null> {
    if (this.isGeneral) {
      return {
        date: this.formatDate(this.cutDate),
        companyId: this.companyId,
        directionId: this.directionId,
        departmentId: this.departmentId
      };
    }
    return {
      employeeNumber: this.employeeNumber.trim() || null,
      startDate: this.startDate ? this.formatDate(this.startDate) : null,
      endDate: this.endDate ? this.formatDate(this.endDate) : null
    };
  }

  private formatDate(date: Date | null): string {
    if (!date) return '';
    const mm = String(date.getMonth() + 1).padStart(2, '0');
    const dd = String(date.getDate()).padStart(2, '0');
    return `${date.getFullYear()}-${mm}-${dd}`;
  }

  /** Hoy en America/Mexico_City (00:00 local), para no permitir cortes futuros. */
  private todayMexico(): Date {
    const [y, m, d] = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Mexico_City', year: 'numeric', month: '2-digit', day: '2-digit'
    }).format(new Date()).split('-').map(Number);
    return new Date(y, m - 1, d);
  }
}
