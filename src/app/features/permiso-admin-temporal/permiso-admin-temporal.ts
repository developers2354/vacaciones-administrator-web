import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { ButtonModule } from 'primeng/button';
import { AutoCompleteModule } from 'primeng/autocomplete';
import { DatePickerModule } from 'primeng/datepicker';
import { VacacionesAdminService } from '../../core/services/vacacionesadmin.service';
import { LoadingSpinnerComponent } from '../../shared/components/loading-spinner/loading-spinner.component';
import { empleadoDataSignal } from '../../core/signals/empleado-data.signal';
import { ToastService } from '../../layouts/components/general/toast.service';
import { getUserMessage } from '../../core/utils/user-error-message.util';
import { USER_MESSAGES } from '../../core/constants/user-messages.constants';
import { VacacionesService } from '../../core/services/vacaciones.service';

@Component({
  selector: 'app-permiso-admin-temporal',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    InputTextModule,
    SelectModule,
    ButtonModule,
    AutoCompleteModule,
    DatePickerModule,
    LoadingSpinnerComponent
  ],
  templateUrl: './permiso-admin-temporal.html',
  styleUrl: './permiso-admin-temporal.scss'
})
export class PermisoAdminTemporalPage implements OnInit {
  private adminService = inject(VacacionesAdminService);
  private toastService = inject(ToastService);
  private userVacacionesService = inject(VacacionesService);
  private empleadoData = empleadoDataSignal;

  hasSubstitute = false;
  existingSubstituteId: number | null = null;
  showNuevaFechaFin = false;
  isLoading = signal(false);
  guardando = false;
  selectedPersonId: string | null = null;

  nuevaFechaFin: Date | null = null;
  dateChanged = false;
  /**
   * Fecha minima permitida para una suplencia nueva: el dia de hoy.
   * Se normaliza a medianoche para que la comparacion del calendario tome el
   * dia completo y no la hora en que se abrio la pantalla.
   */
  readonly minDate: Date = (() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  })();

  /**
   * Fecha minima seleccionable en el campo "Fecha Inicio".
   * Solo restringe cuando se esta asignando una suplencia nueva. Si el
   * colaborador ya tiene una suplencia los campos estan bloqueados y deben
   * poder mostrar la fecha de alta original aunque esa fecha ya haya pasado.
   */
  get minDateInicio(): Date | null {
    return this.hasSubstitute ? null : this.minDate;
  }

  /**
   * Fecha minima seleccionable en el campo "Fecha Fin".
   * Impide elegir una fecha de termino anterior a la fecha de inicio; si aun
   * no se elige inicio se aplica la restriccion general (a partir de hoy).
   * Igual que el campo de inicio, no restringe en modo consulta.
   */
  get minDateFin(): Date | null {
    if (this.hasSubstitute) return null;
    return this.fechaInicio ?? this.minDate;
  }

  form = {
    equipos: '',
    numeroEmpleado: '',
    nombre: '',
    puesto: ''
  };

  /** Fecha de alta (inicio) de la suplencia */
  fechaInicio: Date | null = null;

  /** Fecha de termino (fin) de la suplencia */
  fechaFin: Date | null = null;

  equiposOptions: { label: string; value: string }[] = [];

  empleadoSuggestions: any[] = [];
  selectedEmpleado: any | null = null;

  nombreSuggestions: any[] = [];
  selectedNombre: any | null = null;
  photoBase64: string | null = null;

  ngOnInit(): void {
    this.cargarDepartamentos();
    this.cargarSustitutoExistente();
  }

  private cargarDepartamentos(): void {
    const manager = this.empleadoData();
    if (manager?.personId && manager?.assignmentId) {
      const pId = manager.personId;
      const aId = manager.assignmentId;

      this.adminService.getDepartments(pId, aId).subscribe({
        next: (res) => {
          const centros = res?.data?.response?.centros || [];
          this.equiposOptions = centros.map((c: any) => ({
            label: c.nom_centro,
            value: c.num_centro
          }));
          if (this.equiposOptions.length > 0) {
            const todos = this.equiposOptions.find(o => o.value === '-1');
            this.form.equipos = todos ? todos.value : this.equiposOptions[0].value;
          }
        },
        error: () => { }
      });
    }
  }

  private cargarSustitutoExistente(): void {
    // Solo el gerente titular entra aquí (managerOnlyGuard): siempre sus propios suplentes,
    // nunca la suplencia que él recibió de otro gerente.
    const personIdGerente = String(this.empleadoData()?.personId ?? '');
    if (!personIdGerente) return;

    this.adminService.getSubstitutesManager(personIdGerente).subscribe({
      next: (res) => {
        const data: any[] = res?.data?.response?.data || [];
        const active = data.find(s => s.status === true);
        if (!active) return;

        this.hasSubstitute = true;
        this.existingSubstituteId = active.id ?? null;

        // Pre-popular formulario
        this.form.numeroEmpleado = active.numEmpleado ?? '';
        this.form.nombre = active.nombrePersona ?? '';
        this.form.puesto = active.puesto ?? '';
        this.selectedPersonId = active.personId ?? null;

        // Sincronizar autocompletes
        this.selectedEmpleado = { numero: active.numEmpleado, nombre: active.nombrePersona, puesto: active.puesto, personId: active.personId };
        this.selectedNombre = this.selectedEmpleado;

        // Fechas de la suplencia. Se asignan por separado para que cada campo
        // muestre su dato aunque el otro no venga en la respuesta del API.
        this.fechaInicio = this._parseDate(active.fechaAlta);
        this.fechaFin = this._parseDate(active.fechaFin);

        // Cargar foto del sustituto existente
        if (active.personId) {
          this.adminService.getEmployeePhoto(active.personId).subscribe({
            next: (r) => {
              const photo = r?.data?.response?.photo;
              if (photo) this.photoBase64 = photo;
            },
            error: () => { }
          });
        }
      },
      error: () => { }
    });
  }

  private _parseDate(dateStr: string): Date | null {
    if (!dateStr) return null;
    // Formato esperado del API: YYYY-MM-DD
    const parts = dateStr.trim().split('-');
    if (parts.length !== 3) return null;

    const year = parseInt(parts[0], 10);
    const month = parseInt(parts[1], 10);
    const day = parseInt(parts[2], 10);

    if (isNaN(year) || isNaN(month) || isNaN(day)) return null;

    // Construir fecha (month es 1-12, JavaScript usa 0-11)
    const date = new Date(year, month - 1, day, 0, 0, 0, 0);
    return date;
  }

  onDepartamentoChange(): void {
    this.selectedEmpleado = null;
    this.selectedNombre = null;
    this.form.numeroEmpleado = '';
    this.form.nombre = '';
    this.form.puesto = '';
    this.selectedPersonId = null;
    this.empleadoSuggestions = [];
    this.nombreSuggestions = [];
  }

  onEmpleadoComplete(event: { query: string }): void {
    const q = (event.query ?? '').trim();
    if (q.length < 3 || !/^\d+$/.test(q)) {
      this.empleadoSuggestions = [];
      return;
    }
    this.ejecutarBusqueda({ personNumber: q }, 'empleado');
  }

  onNombreComplete(event: { query: string }): void {
    const q = (event.query ?? '').trim();
    if (q.length < 3 || /^\d+$/.test(q)) {
      this.nombreSuggestions = [];
      return;
    }
    this.ejecutarBusqueda({ displayName: q }, 'nombre');
  }

  private ejecutarBusqueda(searchParam: any, type: 'empleado' | 'nombre'): void {
    const manager = this.empleadoData();
    if (!manager) return;

    const pId = manager.personId;
    const aId = manager.assignmentId;

    const params: any = {
      personId: pId,
      assignmentId: aId,
      departmentId: this.form.equipos,
      limit: 20,
      offset: 0,
      ...searchParam
    };

    this.adminService.searchWorkers(params).subscribe({
      next: (res) => {
        const empleados = res?.data?.response?.empleados || [];
        const mapped = empleados.map((e: any) => ({
          numero: e.num_empleado,
          nombre: e.nom_empleado,
          puesto: e.puesto,
          personId: e.PersonId,
          displayText: `${e.num_empleado} - ${e.nom_empleado}`
        }));
        if (type === 'empleado') this.empleadoSuggestions = mapped;
        else this.nombreSuggestions = mapped;
      },
      error: () => {
        if (type === 'empleado') this.empleadoSuggestions = [];
        else this.nombreSuggestions = [];
      }
    });
  }

  onEmpleadoSelect(emp: any | null): void {
    if (emp && typeof emp === 'object') {
      this.selectedEmpleado = emp;
      this.selectedNombre = emp;
      this.form.numeroEmpleado = emp.numero;
      this.form.nombre = emp.nombre;
      this.form.puesto = emp.puesto;
      this.selectedPersonId = emp.personId ?? null;
      this.photoBase64 = null;

      if (this.selectedPersonId) {
        this.adminService.getEmployeePhoto(this.selectedPersonId).subscribe({
          next: (r) => {
            const photo = r?.data?.response?.photo;
            if (photo) this.photoBase64 = photo;
          },
          error: () => { }
        });
      }
    } else {
      this.limpiarSeleccion();
    }
  }

  private limpiarSeleccion(): void {
    this.selectedEmpleado = null;
    this.selectedNombre = null;
    this.form.numeroEmpleado = '';
    this.form.nombre = '';
    this.form.puesto = '';
    this.selectedPersonId = null;
    this.photoBase64 = null;
  }

  onNumeroEmpleadoInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    input.value = input.value.replace(/[^0-9]/g, '');
    this.form.numeroEmpleado = input.value;
  }

  onNombreInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    input.value = input.value.replace(/[^a-zA-ZáéíóúÁÉÍÓÚñÑ\s]/g, '');
    this.form.nombre = input.value;
  }

  get avatarUrl(): string {
    if (this.photoBase64) {
      return `data:image/png;base64,${this.photoBase64}`;
    }
    const name = this.form.nombre?.trim() || 'Usuario';
    return `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=1C42E8&color=fff&size=200`;
  }

  get allFieldsFilled(): boolean {
    const f = this.form;
    const datosCompletos = [f.numeroEmpleado, f.nombre, f.puesto].every(v => (v ?? '').trim() !== '');
    return datosCompletos && !!this.fechaInicio && !!this.fechaFin;
  }

  /**
   * Se ejecuta al cambiar la fecha de inicio de la suplencia.
   * Si la fecha de fin ya seleccionada quedo antes de la nueva fecha de
   * inicio, se limpia para obligar a capturar un periodo valido.
   */
  onFechaInicioChange(): void {
    if (this.fechaInicio && this.fechaFin && this.fechaFin < this.fechaInicio) {
      this.fechaFin = null;
    }
  }

  onBtnClick(): void {
    if (this.hasSubstitute) {
      this.onQuitarPermiso();
    } else {
      this.onGuardar();
    }
  }

  onGuardar(): void {
    // Validar cada campo específicamente
    if (!this.form.numeroEmpleado?.trim()) {
      this.toastService.show('Falta seleccionar el número de empleado', 'warning');
      return;
    }
    if (!this.form.nombre?.trim()) {
      this.toastService.show('Falta seleccionar el nombre del colaborador', 'warning');
      return;
    }
    if (!this.form.puesto?.trim()) {
      this.toastService.show('Falta seleccionar el puesto', 'warning');
      return;
    }
    if (!this.fechaInicio) {
      this.toastService.show('Falta seleccionar la fecha de inicio', 'warning');
      return;
    }
    if (!this.fechaFin) {
      this.toastService.show('Falta seleccionar la fecha de fin', 'warning');
      return;
    }
    if (this.fechaFin < this.fechaInicio) {
      this.toastService.show('La fecha de fin no puede ser anterior a la fecha de inicio', 'warning');
      return;
    }

    const manager = this.empleadoData();
    if (!manager) return;

    const aId = manager.assignmentId;

    // El gerente de la suplencia es el usuario de la sesión: lo fija el backend con el token.
    const payload = {
      numEmpleado: this.form.numeroEmpleado,
      personId: this.selectedPersonId,
      nombrePersona: this.form.nombre,
      fechaAlta: this.formatDate(this.fechaInicio),
      fechaFin: this.formatDate(this.fechaFin),
      assignmentIdGerente: aId,
      puesto: this.form.puesto
    };

    // 1.2.4 (DEF): no se puede asignar como suplente a quien está de vacaciones en ese periodo.
    this.guardando = true;
    this.userVacacionesService.getScheduleVacations(String(this.selectedPersonId ?? '')).subscribe({
      next: (res) => {
        if (this._tieneVacacionesEnPeriodo(res, this.fechaInicio!, this.fechaFin!)) {
          this.guardando = false;
          this.toastService.show(USER_MESSAGES.SUPLENTE_DE_VACACIONES, 'warning');
          return;
        }
        this._guardarSuplencia(payload);
      },
      // Si no se puede consultar el calendario del candidato no se bloquea la suplencia.
      error: () => this._guardarSuplencia(payload)
    });
  }

  /** Ausencias vigentes (no rechazadas ni retiradas) que se traslapan con el periodo de la suplencia. */
  private _tieneVacacionesEnPeriodo(res: any, inicio: Date, fin: Date): boolean {
    const lista: any[] = Array.isArray(res?.data?.response) ? res.data.response
      : (Array.isArray(res?.data) ? res.data : (Array.isArray(res) ? res : []));
    const desde = this.formatDate(inicio);
    const hasta = this.formatDate(fin);
    const descartadas = ['DENIED', 'WITHDRAWN', 'ORA_WITHDRAWN', 'CANCELED', 'CANCELLED', 'SAVED'];
    return lista.some(a => {
      const status = String(a?.status ?? '').toUpperCase();
      const ini = String(a?.startDate ?? '').slice(0, 10);
      const end = String(a?.endDate ?? a?.startDate ?? '').slice(0, 10);
      return !!ini && !descartadas.includes(status) && ini <= hasta && end >= desde;
    });
  }

  private _guardarSuplencia(payload: any): void {
    this.guardando = true;
    this.adminService.saveSubstitute(payload).subscribe({
      next: (res) => {
        this.guardando = false;
        const msg = res?.data?.response?.message ?? 'Suplencia registrada correctamente.';
        this.toastService.show(msg, 'success');
        this.hasSubstitute = true;
        setTimeout(() => window.location.reload(), 1500);
      },
      error: (err) => {
        this.guardando = false;
        this.toastService.show(getUserMessage(err), 'error');
      }
    });
  }

  onMostrarNuevaFecha(): void {
    this.showNuevaFechaFin = true;
  }

  onNuevaFechaFinChange(): void {
    this.dateChanged = !!this.nuevaFechaFin;
  }

  onActualizar(): void {
    if (!this.nuevaFechaFin || this.existingSubstituteId == null) return;

    const payload = { fechaFin: this.formatDate(this.nuevaFechaFin) };

    this.adminService.patchSubstitute(this.existingSubstituteId, payload).subscribe({
      next: (res) => {
        const msg = res?.message ?? 'Operación realizada correctamente.';
        this.toastService.show(msg, 'success');
        setTimeout(() => window.location.reload(), 1500);
      },
      error: (err) => {
        this.toastService.show(getUserMessage(err), 'error');
      }
    });
  }

  onQuitarPermiso(): void {
    if (this.existingSubstituteId == null) return;

    this.isLoading.set(true);
    this.adminService.deleteSubstitute(this.existingSubstituteId).subscribe({
      next: (res) => {
        this.isLoading.set(false);
        const msg = res?.message ?? 'Operación realizada correctamente.';
        this.toastService.show(msg, 'success');
        setTimeout(() => window.location.reload(), 1500);
      },
      error: (err) => {
        this.isLoading.set(false);
        this.toastService.show(getUserMessage(err), 'error');
      }
    });
  }

  private formatDate(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }
}
