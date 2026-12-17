import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SelectModule } from 'primeng/select';
import { DatePickerModule } from 'primeng/datepicker';
import { ToggleSwitchModule } from 'primeng/toggleswitch';
import { AutoCompleteModule } from 'primeng/autocomplete';
import { VacacionesAdminService } from '../../../core/services/vacacionesadmin.service';
import {
  SolicitudesFilterModel,
  INITIAL_FILTER
} from './solicitudes-filter.model';
import { equipoGerente, managerIdEquipo } from '../../../core/signals/menu-role.signal';
import { empleadoDataSignal } from '../../../core/signals/empleado-data.signal';

@Component({
  selector: 'app-vacation-filter',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    SelectModule,
    DatePickerModule,
    ToggleSwitchModule,
    AutoCompleteModule
  ],
  templateUrl: './solicitudes-filter.component.html',
  styleUrl: './solicitudes-filter.component.scss'
})
export class VacationFilterComponent implements OnInit {
  @Output() filterApply = new EventEmitter<SolicitudesFilterModel>();
  @Output() filterClose = new EventEmitter<void>();

  @Input() showTeams = true;
  @Input() showEmployeeName = true;
  @Input() showStatus = true;
  @Input() showOverlaps = true;
  @Input() showCalendar = true;
  /** 'team': sugerencias desde /team/data (mismas reglas que el listado de Solicitudes, sin el propio usuario). */
  @Input() nameSource: 'workers' | 'team' = 'workers';


  filterEquipos = INITIAL_FILTER.equipos;
  filterNombreEmpleado = INITIAL_FILTER.nombreEmpleado;
  filterMonth: number | null = INITIAL_FILTER.month;
  filterYear: number | null = INITIAL_FILTER.year;
  filterMonthDate: Date | null = null;

  filterEstatusAprobados = INITIAL_FILTER.estatusAprobados;
  filterEstatusCancelados = INITIAL_FILTER.estatusCancelados;
  filterEstatusReagendados = INITIAL_FILTER.estatusReagendados;
  filterMostrarEmpalmados = INITIAL_FILTER.mostrarEmpalmados;

  equiposOptions: { label: string; value: string }[] = [];
  selectedNombreObj: any = null;
  nombreSuggestions: { nombre: string; numero: string }[] = [];

  private readonly MONTH_NAMES = [
    'Enero','Febrero','Marzo','Abril','Mayo','Junio',
    'Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'
  ];

  constructor(private vacacionesAdminService: VacacionesAdminService) {}

  ngOnInit(): void {
    this.cargarDepartamentos();
  }

  get filterMonthLabel(): string {
    if (this.filterMonth && this.filterYear) {
      return `${this.MONTH_NAMES[this.filterMonth - 1]} ${this.filterYear}`;
    }
    return '';
  }

  private cargarDepartamentos(): void {
    const { personId, assignmentId } = equipoGerente();
    if (!personId || !assignmentId) return;

    this.vacacionesAdminService.getDepartments(personId, assignmentId).subscribe({
      next: (res: any) => {
        const centros = res?.data?.response?.centros || [];
        // Agregar opción por defecto vacía al inicio y todos los departamentos (incluyendo TODOS)
        this.equiposOptions = [
          { label: 'Selecciona un departamento', value: '' },
          ...centros.map((c: any) => ({ label: c.nom_centro, value: c.num_centro }))
        ];
        // Por defecto seleccionar vacío
        this.filterEquipos = '';
      },
      error: () => { this.equiposOptions = []; }
    });
  }

  onMonthSelect(): void {
    if (this.filterMonthDate) {
      this.filterMonth = this.filterMonthDate.getMonth() + 1;
      this.filterYear = this.filterMonthDate.getFullYear();
    } else {
      this.filterMonth = null;
      this.filterYear = null;
    }
  }

  onNombreComplete(event: any): void {
    const query = (event.query ?? '').trim();
    if (query.length < 2) {
      this.nombreSuggestions = [];
      return;
    }

    if (this.nameSource === 'team') {
      this.sugerirDesdeEquipo(query);
      return;
    }

    const { personId, assignmentId } = equipoGerente();
    if (!personId || !assignmentId) return;

    const params: any = {
      personId,
      assignmentId,
      displayName: query,
      limit: 20,
      offset: 0
    };

    if (this.filterEquipos && this.filterEquipos !== '-1') {
      params.departmentId = this.filterEquipos;
    }

    this.vacacionesAdminService.searchWorkers(params).subscribe({
      next: (res: any) => {
        const empleados = res?.data?.response?.empleados || [];
        this.nombreSuggestions = empleados.map((e: any) => ({
          nombre: e.nom_empleado,
          numero: e.num_empleado
        }));
      },
      error: () => { this.nombreSuggestions = []; }
    });
  }

  private sugerirDesdeEquipo(query: string): void {
    const conDepartamento = !!this.filterEquipos && this.filterEquipos !== '-1';
    const managerId = conDepartamento ? '' : managerIdEquipo();
    if (!conDepartamento && !managerId) return;
    const propio = String(empleadoDataSignal()?.personId ?? '');

    this.vacacionesAdminService.getTeamData(managerId, 20, 0, {
      departmentId: conDepartamento ? this.filterEquipos : undefined,
      month: this.filterMonth,
      year: this.filterYear,
      query
    }).subscribe({
      next: (res: any) => {
        const equipo: any[] = res?.data?.response || [];
        this.nombreSuggestions = equipo
          .filter(m => String(m.personId ?? '') !== propio)
          .map(m => ({ nombre: m.displayName, numero: m.workerNumber }));
      },
      error: () => { this.nombreSuggestions = []; }
    });
  }

  onNombreSelect(item: any): void {
    if (item && typeof item === 'object') {
      this.filterNombreEmpleado = item.nombre ?? '';
    }
  }

  clearFilters(): void {
    this.filterEquipos = this.equiposOptions.find(o => o.value === '-1')?.value ?? INITIAL_FILTER.equipos;
    this.filterNombreEmpleado = INITIAL_FILTER.nombreEmpleado;
    this.selectedNombreObj = null;
    this.nombreSuggestions = [];
    this.filterMonthDate = null;
    this.filterMonth = INITIAL_FILTER.month;
    this.filterYear = INITIAL_FILTER.year;
    this.filterEstatusAprobados = INITIAL_FILTER.estatusAprobados;
    this.filterEstatusCancelados = INITIAL_FILTER.estatusCancelados;
    this.filterEstatusReagendados = INITIAL_FILTER.estatusReagendados;
    this.filterMostrarEmpalmados = INITIAL_FILTER.mostrarEmpalmados;
  }

  applyFilters(): void {
    if (this.selectedNombreObj && typeof this.selectedNombreObj === 'object') {
      this.filterNombreEmpleado = this.selectedNombreObj.nombre ?? '';
    } else if (typeof this.selectedNombreObj === 'string') {
      this.filterNombreEmpleado = this.selectedNombreObj;
    }

    console.log('[VacationFilterComponent] applyFilters - equipos valor:', this.filterEquipos);

    this.filterApply.emit({
      equipos: this.filterEquipos,
      nombreEmpleado: this.filterNombreEmpleado,
      month: this.filterMonth,
      year: this.filterYear,
      estatusAprobados: this.filterEstatusAprobados,
      estatusCancelados: this.filterEstatusCancelados,
      estatusReagendados: this.filterEstatusReagendados,
      mostrarEmpalmados: this.filterMostrarEmpalmados,
    });
    this.filterClose.emit();
  }
}
