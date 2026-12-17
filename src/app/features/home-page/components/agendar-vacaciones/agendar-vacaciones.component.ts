import { AfterViewInit, Component, ElementRef, EventEmitter, OnDestroy, OnInit, Output, ViewChild, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { SelectModule } from 'primeng/select';
import { ToggleSwitchModule } from 'primeng/toggleswitch';
import { RadioButtonModule } from 'primeng/radiobutton';
import { DatePickerModule } from 'primeng/datepicker';

import { concat } from 'rxjs';
import { VacacionesService } from '../../../../core/services/vacaciones.service';
import { ToastService } from '../../../../layouts/components/general/toast.service';
import { empleadoDataSignal } from '../../../../core/signals/empleado-data.signal';
import { PopupComponent } from '../../../../shared/components/popup/popup.component';
import { LoadingSpinnerComponent } from '../../../../shared/components/loading-spinner/loading-spinner.component';
import { getUserMessage, getMensajeFechasEmpalmadas } from '../../../../core/utils/user-error-message.util';
import { saldosPorConcepto, totalSaldo, SaldoConcepto } from '../../../../core/utils/saldos.util';
import { observeWidthEm, mesesQueCaben } from '../../../../core/utils/resize.util';

/**
 * Día tal como se edita dentro del diálogo de configuración de medios días.
 * Es una copia de trabajo: solo se vuelca al mapa de selección si el usuario
 * acepta el diálogo, de modo que cancelar no deje cambios a medias.
 */
type DiaConfigurable = {
    fecha: string;
    fechaVisible: Date;
    esMedioDia: boolean;
    turno: 'm' | 'v';
};

@Component({
    selector: 'app-agendar-vacaciones',
    standalone: true,
    imports: [
        CommonModule,
        FormsModule,
        SelectModule,
        ToggleSwitchModule,
        RadioButtonModule,
        DatePickerModule,
        PopupComponent,
        LoadingSpinnerComponent
    ],
    templateUrl: './agendar-vacaciones.component.html',
    styleUrl: './agendar-vacaciones.component.scss'
})
export class AgendarVacacionesComponent implements OnInit, AfterViewInit, OnDestroy {
    /** Meses visibles: 2 si caben, 1 en pantallas angostas o escaladas (125-150%). */
    public readonly mesesCalendario = signal(2);
    @ViewChild('calendarWrapper') private calendarWrapper?: ElementRef<HTMLElement>;
    private dejarDeObservar?: () => void;

    availableDays: number | null = null;
    @Output() saveComplete = new EventEmitter<any>();
    @Output() cancelComplete = new EventEmitter<void>();

    private vacacionesService = inject(VacacionesService);
    private toastService = inject(ToastService);
    private router = inject(Router);

    // Lógica de Selección (Map based, día a día)
    public selectionMap: Map<string, { type: 'full' | 'half', shift?: 'm' | 'v' }> = new Map();
    public dummyDate: Date | null = null;
    public minDate: Date = new Date();
    public showConfirmDialog: boolean = false;
    public isLoading: boolean = false;

    public employeeDetail: any = null;
    vacationTypes: any[] = [];
    selectedVacationType: string | null = null;

    /** Controla la visibilidad del diálogo para configurar los medios días. */
    public mostrarConfigMediosDias: boolean = false;

    /** Copia de trabajo de los días elegidos mientras el diálogo está abierto. */
    public diasConfigurables: DiaConfigurable[] = [];

    ngOnInit(): void {
        // En lugar de volver a consultar el API, usamos la data que ya reside en el signal global
        const profile = empleadoDataSignal();

        if (profile) {
            this.employeeDetail = profile;
        }

        this._cargarTiposVacaciones();
    }

    /** Suma de los saldos mostrados en las tarjetas. */
    get totalSaldo(): number {
        return totalSaldo(this.saldosPorConcepto);
    }

    /** RF29: saldos disponibles por concepto (ver core/utils/saldos.util.ts). */
    get saldosPorConcepto(): SaldoConcepto[] {
        return saldosPorConcepto(this.vacationTypes);
    }

    tonoDe(concepto: string): string {
        const c = concepto.toLowerCase();
        if (c.includes('directiv')) return 'directivo';
        if (c.includes('adicional')) return 'adicional';
        if (c.includes('pendiente')) return 'pendiente';
        return 'decision';
    }

    /** Un cuadro por día disponible, coloreado por concepto; las fracciones se pintan como medio día. */
    get diasTira(): { tono: string; medio: boolean }[] {
        return this.saldosPorConcepto.flatMap(s => {
            const tono = this.tonoDe(s.concepto);
            const completos = Math.floor(s.dias);
            const dias = Array.from({ length: completos }, () => ({ tono, medio: false }));
            return s.dias > completos ? [...dias, { tono, medio: true }] : dias;
        });
    }

    get resumenTira(): string {
        const partes = this.saldosPorConcepto.filter(s => s.dias > 0).map(s => `${s.dias} ${s.concepto.toLowerCase()}`);
        return `${this.totalSaldo} días disponibles: ${partes.join(', ')}`;
    }

    ngAfterViewInit(): void {
        const el = this.calendarWrapper?.nativeElement;
        if (el) {
            this.dejarDeObservar = observeWidthEm(el, ancho => this.mesesCalendario.set(mesesQueCaben(ancho)));
        }
    }

    ngOnDestroy(): void {
        this.dejarDeObservar?.();
    }

    /**
     * Carga el catálogo de tipos de vacaciones desde el servicio
     */
    private _cargarTiposVacaciones(): void {
        const profile = empleadoDataSignal();
        const personId = profile?.personId;
        const assignmentId = profile?.assignmentId;
        const legalEntityId = profile?.legalEntityId;

        if (!personId || !assignmentId || !legalEntityId) return;

        this.vacacionesService.getTiposVacaciones(personId, assignmentId, legalEntityId).subscribe({
            next: (response) => {
                this.vacationTypes = Array.isArray(response) ? response : (response.data?.response ?? response.data ?? []);
            },
            error: (err) => {
                this.toastService.show(getUserMessage(err), 'error');
            }
        });
    }

    /**
     * Se ejecuta cuando cambia el tipo de vacaciones seleccionado.
     * Consulta el saldo disponible para ese tipo.
     */
    /**
     * Se ejecuta cuando cambia el tipo de vacaciones seleccionado.
     * Actualiza el saldo de días disponibles para el tipo seleccionado.
     */
    public alCambiarTipoVacaciones(): void {
        if (!this.selectedVacationType || this.vacationTypes.length === 0) {
            this.availableDays = null;
            return;
        }

        // Buscar el tipo seleccionado en la lista cargada previamente
        const type = this.vacationTypes.find(t => t.id === this.selectedVacationType);
        
        if (type) {
            this.availableDays = type.diasDisponibles ?? 0;
        } else {
            this.availableDays = 0;
        }
    }

    /**
     * Maneja la selección de una fecha en el calendario.
     * Agrega el día al mapa de selección como día completo, o lo quita si ya
     * estaba elegido. La duración y el turno se definen aparte, en el diálogo
     * de configuración de medios días.
     */
    public manejarSeleccionFecha(event: any): void {
        if (!this.selectedVacationType) {
            this.toastService.show('Por favor seleccione un tipo de vacaciones primero', 'warning');
            this.dummyDate = null;
            return;
        }

        if (this.availableDays !== null && this.availableDays <= 0) {
            this.toastService.show('El tipo de vacaciones seleccionado no tiene días disponibles', 'warning');
            this.dummyDate = null;
            return;
        }

        const dateKey = this._coreDateToISO(event);

        // Un segundo clic sobre un día ya elegido lo quita de la selección.
        // Antes ese clic servía para alternar entre día completo y medio día,
        // pero eso ahora se configura en el diálogo, así que el calendario
        // únicamente agrega o quita días.
        if (this.selectionMap.has(dateKey)) {
            this.selectionMap.delete(dateKey);
            this.selectionMap = new Map(this.selectionMap);
            return;
        }

        // El día entra siempre como día completo, pero el usuario todavía puede
        // convertirlo en medio día. Por eso basta con que quepa como medio día:
        // así alguien con 5.5 días disponibles puede elegir 6 fechas y marcar
        // una como medio día. Si al final lo deja completo y excede el saldo,
        // el guardado se bloquea con excedeDiasDisponibles.
        if (this.availableDays !== null && this.totalDays + 0.5 > this.availableDays) {
            this.toastService.show('Seleccione días dentro del total disponible', 'warning');
            return;
        }

        this.selectionMap.set(dateKey, { type: 'full' });
        this.selectionMap = new Map(this.selectionMap);
    }

    /**
     * Abre el diálogo para configurar medios días. Vuelca la selección actual
     * en una copia de trabajo ordenada por fecha. La fecha se guarda también
     * como Date construida a medianoche local, porque el pipe date interpreta
     * las cadenas YYYY-MM-DD como UTC y en México correrían un día.
     */
    public abrirConfigMediosDias(): void {
        this.diasConfigurables = Array.from(this.selectionMap.entries())
            .sort(([a], [b]) => a.localeCompare(b))
            .map(([fecha, seleccion]) => ({
                fecha,
                fechaVisible: new Date(fecha + 'T00:00:00'),
                esMedioDia: seleccion.type === 'half',
                turno: seleccion.shift ?? 'm'
            }));
        this.mostrarConfigMediosDias = true;
    }

    /**
     * Aplica al calendario lo capturado en el diálogo y lo cierra. Se reconstruye
     * el mapa completo para que la vista detecte el cambio de referencia.
     */
    public aplicarConfigMediosDias(): void {
        const actualizado = new Map<string, { type: 'full' | 'half', shift?: 'm' | 'v' }>();
        this.diasConfigurables.forEach((dia) => {
            actualizado.set(dia.fecha, dia.esMedioDia
                ? { type: 'half', shift: dia.turno }
                : { type: 'full' });
        });
        this.selectionMap = actualizado;
        this.mostrarConfigMediosDias = false;
    }

    /**
     * Cierra el diálogo descartando la copia de trabajo, dejando el calendario
     * tal como estaba antes de abrirlo.
     */
    public cancelarConfigMediosDias(): void {
        this.mostrarConfigMediosDias = false;
    }

    /**
     * Total de días que resultaría de aplicar lo capturado en el diálogo. Sirve
     * para mostrar el conteo en vivo mientras el usuario marca medios días.
     */
    get totalDiasConfigurados(): number {
        return this.diasConfigurables.reduce(
            (total, dia) => total + (dia.esMedioDia ? 0.5 : 1), 0);
    }

    /**
     * Indica que la selección supera el saldo disponible. Puede pasar porque
     * los días entran como día completo y el usuario todavía no marca cuáles
     * serán medio día; mientras esté en true no se permite guardar.
     */
    get excedeDiasDisponibles(): boolean {
        return this.availableDays !== null && this.totalDays > this.availableDays;
    }

    /**
     * Obtiene la clase CSS correspondiente para pintar el día seleccionado en el calendario.
     */
    public obtenerClaseDia(date: any): string {
        const dateStr = this._formatToISO(date);
        const selection = this.selectionMap.get(dateStr);
        if (selection?.type === 'full') return 'day-full';
        if (selection?.type === 'half') return 'day-half';
        return '';
    }

    private _coreDateToISO(date: Date): string {
        const y = date.getFullYear();
        const m = (date.getMonth() + 1).toString().padStart(2, '0');
        const d = date.getDate().toString().padStart(2, '0');
        return `${y}-${m}-${d}`;
    }

    private _formatToISO(pDate: any): string {
        if (!pDate) return '';
        const year = pDate.year;
        const month = (pDate.month + 1).toString().padStart(2, '0');
        const day = pDate.day.toString().padStart(2, '0');
        return `${year}-${month}-${day}`;
    }

    get startDate(): Date | null {
        const keys = Array.from(this.selectionMap.keys()).sort();
        return keys.length > 0 ? new Date(keys[0] + 'T00:00:00') : null;
    }

    get endDate(): Date | null {
        const keys = Array.from(this.selectionMap.keys()).sort();
        return keys.length > 0 ? new Date(keys[keys.length - 1] + 'T00:00:00') : null;
    }

    get totalDays(): number {
        let total = 0;
        this.selectionMap.forEach((selection) => {
            total += (selection.type === 'half' ? 0.5 : 1);
        });
        return total;
    }

    get isSaveDisabled(): boolean {
        return this.selectionMap.size === 0 || !this.selectedVacationType || !this.employeeDetail || this.isLoading || this.excedeDiasDisponibles;
    }

    /**
     * Muestra el diálogo emergente para confirmar el guardado de las vacaciones.
     */
    public confirmarGuardado() {
        if (this.isSaveDisabled) return;
        this.showConfirmDialog = true;
    }

    /**
     * Envía la solicitud de vacaciones seleccionadas al servidor mediante el servicio.
     */
    public ejecutarGuardado() {
        this.showConfirmDialog = false;
        this.isLoading = true;

        const periods = this._groupIntoPeriods();
        // Nombre del tipo de vacaciones seleccionado (texto visible en el select) para comments
        const selectedType = this.vacationTypes.find(t => t.id === this.selectedVacationType);

        // El dueño de la solicitud es el usuario de la sesión: lo fija el backend con el token.
        const base = {
            assignmentId: this.employeeDetail?.assignmentId,
            legalEntityId: this.employeeDetail?.legalEntityId,
            absenceTypeId: this.selectedVacationType,
            comments:     selectedType?.name ?? '',
            employeeName: this.employeeDetail?.name ?? ''
        };

        const requests = periods.map(dates =>
            this.vacacionesService.saveVacations({ ...base, dates })
        );

        let lastResponse: any = null;
        concat(...requests).subscribe({
            next: (res) => { lastResponse = res; },
            error: (err) => {
                this.isLoading = false;
                // Si el guardado falla porque las fechas se empalman con otra
                // ausencia se muestra un mensaje especifico; el resto de errores
                // conserva el mensaje generico.
                this.toastService.show(getMensajeFechasEmpalmadas(err) ?? getUserMessage(err), 'error');
            },
            complete: () => {
                this.isLoading = false;
                const resData = lastResponse?.data?.response?.[0] || lastResponse?.data?.[0] || {};
                const message = resData.des_otromensaje || resData.des_mensaje || lastResponse?.meta?.message || 'Vacaciones registradas correctamente';
                const severity = resData.clv_estado === 1 ? 'success' : 'info';
                this.toastService.show(message, severity);
                this.saveComplete.emit(lastResponse?.data);
                this.router.navigate(['/home']);
            }
        });
    }

    private _groupIntoPeriods(): Array<Array<{ date: string; duration: number; tipo?: string; turno?: string }>> {
        const sorted = Array.from(this.selectionMap.entries())
            .sort(([a], [b]) => a.localeCompare(b));

        const periods: Array<Array<{ date: string; duration: number; tipo?: string; turno?: string }>> = [];
        let current: Array<{ date: string; duration: number; tipo?: string; turno?: string }> = [];

        for (const [dateKey, sel] of sorted) {
            const tipo = sel.type === 'full' ? 'c' : (sel.shift ?? 'm');
            const item: any = {
                date: dateKey,
                duration: sel.type === 'full' ? 1 : 0.5,
                tipo,
                turno: tipo === 'c' ? 'Completo' : tipo === 'm' ? 'Matutino' : 'Vespertino'
            };

            if (current.length === 0) {
                current.push(item);
            } else {
                const prev = new Date(current[current.length - 1].date + 'T00:00:00');
                const next = new Date(dateKey + 'T00:00:00');
                const diff = (next.getTime() - prev.getTime()) / 86_400_000;
                if (diff === 1) {
                    current.push(item);
                } else {
                    periods.push(current);
                    current = [item];
                }
            }
        }

        if (current.length > 0) periods.push(current);
        return periods;
    }

    /**
     * Inicia el proceso de guardado de las vacaciones seleccionadas.
     */
    guardar() {
        // Redirigir a confirmación
        this.confirmarGuardado();
    }

    /**
     * Cancela la acción de agendar vacaciones y redirige al home.
     */
    cancelar() {
        this.cancelComplete.emit();
        this.resetForm();
        this.router.navigate(['/home']);
    }

    /**
     * Limpia la selección de días en el mapa de fechas.
     */
    public limpiarSeleccion() {
        this.selectionMap = new Map();
    }

    resetForm() {
        this.selectionMap = new Map();
        this.selectedVacationType = null;
        this.availableDays = null;
        this.diasConfigurables = [];
        this.mostrarConfigMediosDias = false;
    }
}
