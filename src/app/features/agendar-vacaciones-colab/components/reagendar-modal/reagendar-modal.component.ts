import { Component, ElementRef, OnDestroy, OnInit, ViewChild, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DynamicDialogRef, DynamicDialogConfig } from 'primeng/dynamicdialog';
import { ButtonModule } from 'primeng/button';
import { ToggleSwitchModule } from 'primeng/toggleswitch';
import { RadioButtonModule } from 'primeng/radiobutton';
import { DatePickerModule } from 'primeng/datepicker';
import { TextareaModule } from 'primeng/textarea';
import { VacacionesService } from '../../../../core/services/vacaciones.service';
import { ToastService } from '../../../../layouts/components/general/toast.service';
import { ConfirmationService } from 'primeng/api';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { LoadingSpinnerComponent } from '../../../../shared/components/loading-spinner/loading-spinner.component';
import { PopupComponent } from '../../../../shared/components/popup/popup.component';
import { empleadoDataSignal } from '../../../../core/signals/empleado-data.signal';
import { getUserMessage } from '../../../../core/utils/user-error-message.util';
import { observeWidthEm, mesesQueCaben } from '../../../../core/utils/resize.util';

/**
 * Forma de cada entrada del mapa de selección del calendario: la duración del
 * día y, cuando es medio día, el turno elegido.
 */
type SeleccionDia = { type: 'full' | 'half'; turno: 'matutino' | 'vespertino' | null };

/**
 * Día tal como se edita dentro del diálogo de configuración de medios días.
 * Es una copia de trabajo: solo se vuelca al mapa de selección si el usuario
 * acepta el diálogo. El turno se maneja aquí como 'm'/'v' para que los radios
 * del diálogo sean simples; se traduce a matutino/vespertino al aplicarlo.
 */
type DiaConfigurable = {
  fecha: string;
  fechaVisible: Date;
  esMedioDia: boolean;
  turno: 'm' | 'v';
};

@Component({
  selector: 'app-reagendar-modal',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ButtonModule,
    ToggleSwitchModule,
    RadioButtonModule,
    DatePickerModule,
    TextareaModule,
    ConfirmDialogModule,
    LoadingSpinnerComponent,
    PopupComponent
  ],
  providers: [ConfirmationService],
  templateUrl: './reagendar-modal.component.html',
  styleUrl: './reagendar-modal.component.scss'
})
export class ReagendarModalComponent implements OnInit, OnDestroy {
  /** Meses visibles: 2 si caben en el modal, 1 en pantallas angostas o escaladas. */
  public readonly mesesCalendario = signal(2);
  private dejarDeObservar?: () => void;

  /** El calendario se renderiza tras cargar el detalle, por eso se observa con un setter. */
  @ViewChild('calSection') set calSection(ref: ElementRef<HTMLElement> | undefined) {
    this.dejarDeObservar?.();
    this.dejarDeObservar = ref
      ? observeWidthEm(ref.nativeElement, ancho => this.mesesCalendario.set(mesesQueCaben(ancho)))
      : undefined;
  }

  ngOnDestroy(): void {
    this.dejarDeObservar?.();
  }


  private ref = inject(DynamicDialogRef);
  private config = inject(DynamicDialogConfig);
  private vacacionesService = inject(VacacionesService);
  private toastService = inject(ToastService);
  private confirmationService = inject(ConfirmationService);

  public absenceId: string = '';
  public details: any = null;
  public loading: boolean = true;
  public minDate: Date = new Date();
  public absenceTypeLabel: string = '';
  public calendarViewDate: Date = new Date();
  /** Motivo capturado por el usuario para justificar el reagendado. */
  public comments: string = '';
  public isLoadingReagendado = signal(false);
  /** personId del dueño de la ausencia; si no llega por data, usa el del usuario logueado. */
  public personId: string = '';
  /** dayType del período (m/v para matutino/vespertino). */
  public dayType: string = '';

  /**
   * Indica que el reagendado lo esta capturando un gerente titular. Solo en ese
   * caso se envian los datos del gerente en el guardado. Llega desde la pantalla
   * que abre el modal y no se deduce del rol del usuario, porque un gerente
   * tambien reagenda sus propias vacaciones y ahi debe comportarse como
   * colaborador.
   */

  /**
   * Dias que actualmente tiene la ausencia, ya formateados para el resumen del
   * modal. Se calcula una sola vez al cargar el detalle para no recalcularlo en
   * cada ciclo de deteccion de cambios.
   */
  public diasActuales: Array<{ fecha: Date; descripcion: string; esMedioDia: boolean }> = [];

  /**
   * Dias que el usuario esta eligiendo en el calendario para el reagendado, ya
   * formateados para el resumen. Se recalcula cuando cambia la seleccion en vez
   * de exponerse como getter, para no rehacer el arreglo en cada ciclo de
   * deteccion de cambios.
   */
  public diasSeleccionados: Array<{ fecha: Date; descripcion: string; esMedioDia: boolean }> = [];

  // Modelo de Selección día a día
  public selectionMap: Map<string, SeleccionDia> = new Map();
  public hasChangedSelection: boolean = false;

  /** Controla la visibilidad del diálogo para configurar los medios días. */
  public mostrarConfigMediosDias: boolean = false;

  /** Copia de trabajo de los días elegidos mientras el diálogo está abierto. */
  public diasConfigurables: DiaConfigurable[] = [];

  get maxDays(): number {
    if (!this.details?.num_dias && !this.details?.dates?.length) return Infinity;

    const parsed = parseFloat(this.details.num_dias?.toString() || '0');

    // Si num_dias es 0, verificar si es un medio día
    if (parsed === 0) {
      // Método 1: revisar si dayType (pasado desde el padre) es matutino/vespertino
      if (this.dayType) {
        const tipo = this.dayType.toString().toUpperCase().trim();
        if (tipo === 'M' || tipo === 'V' || tipo.includes('MAT') || tipo.includes('VESP')) {
          return 0.5;
        }
      }

      // Método 2: revisar si tipo en details es matutino/vespertino
      const tipo = this.details?.tipo?.toString().toUpperCase().trim() || '';
      if (tipo.includes('MAT') || tipo.includes('VESP') || tipo === 'M' || tipo === 'V') {
        return 0.5;
      }

      // Método 3: revisar si los dates tienen duration 0.5 (medio día detectado)
      if (this.details?.dates?.some((d: any) => d.duration === 0.5)) {
        return 0.5;
      }
    }

    return !isNaN(parsed) ? parsed : Infinity;
  }

  get absenceTypeName(): string {
    return this.absenceTypeLabel || this.details?.absenceType || '---';
  }

  // Dummy model para el datepicker p-datepicker
  public dummyDate: Date | null = null;

  ngOnInit(): void {
    this.absenceId = this.config.data?.absenceId;
    this.absenceTypeLabel = this.config.data?.absenceType || '';
    this.personId = this.config.data?.personId || empleadoDataSignal()?.personId || '';
    this.dayType = this.config.data?.dayType || '';

    if (this.absenceId) {
      this._loadVacationDetails();
    } else {
      this.toastService.show('No se proporcionó el ID de la ausencia', 'error');
      this.ref.close();
    }
  }

  private _loadVacationDetails(): void {
    this.loading = true;
    const personId = this.personId;

    this.vacacionesService.getVacationDetails(this.absenceId, personId).subscribe({
      next: (response) => {
        const rawData = response.data?.response?.[0] || response.data?.[0] || response.data || {};

        // Mapear el nuevo formato al formato que espera el componente.
        // Se prefiere el arreglo "days" del API porque trae la duracion y el
        // turno de cada dia; si no viene se usa el calculo anterior por rango.
        const processedDates = this._procesarDiasDetallados(rawData) ?? this._processDatesFromV2(rawData);
        this.details = { ...rawData, dates: processedDates };

        if (processedDates.length > 0) {
          this.calendarViewDate = new Date(processedDates[0].date + 'T00:00:00');
        }

        this._prepararResumenDeDias(processedDates);

        this.loading = false;
      },
      error: (err) => {
        this.loading = false;
        this.toastService.show(getUserMessage(err), 'error');
        this.ref.close();
      }
    });
  }

  /**
   * Procesa las fechas del formato V2 ("Día, DD-MM-YYYY") hacia el array de dates interno
   */
  private _processDatesFromV2(data: any): any[] {
    if (!data.fec_ini || !data.fec_fin) return [];

    const parseDate = (dateStr: string) => {
      // Formato: "Miércoles, 27-05-2026"
      const parts = dateStr.split(', ');
      if (parts.length < 2) return null;
      const [day, month, year] = parts[1].split('-').map(Number);
      return new Date(year, month - 1, day);
    };

    const start = parseDate(data.fec_ini);
    const end = parseDate(data.fec_fin);

    if (!start || !end) return [];

    const dates = [];
    let current = new Date(start);

    // Si num_dias contiene "0.5", asumimos que es medio día
    let isHalf = data.num_dias?.toString().includes('0.5');

    // Si num_dias es 0 pero el tipo es matutino/vespertino, también es medio día
    if (!isHalf && parseFloat(data.num_dias?.toString() || '0') === 0) {
      const tipo = data.tipo?.toString().toUpperCase().trim() || '';
      isHalf = tipo.includes('MAT') || tipo.includes('VESP') || tipo === 'M' || tipo === 'V';
    }

    while (current <= end) {
      dates.push({
        date: this._coreDateToISO(current),
        duration: isHalf ? 0.5 : 1
      });
      current.setDate(current.getDate() + 1);
    }
    return dates;
  }

  /**
   * Construye el arreglo de dias a partir del arreglo "days" que devuelve el
   * detalle de la ausencia. Cada elemento trae su propia duracion y su turno,
   * lo que permite representar periodos mixtos (dias completos y medios dias
   * dentro del mismo folio). Devuelve null cuando el API no envia "days", para
   * que el llamador use el calculo anterior basado en el rango de fechas.
   * El resultado se ordena por fecha porque el resto del componente asume que
   * el arreglo viene en orden cronologico (primer dia, fecha inicio y fin).
   */
  private _procesarDiasDetallados(data: any): any[] | null {
    const dias = Array.isArray(data?.days) ? data.days : [];
    if (dias.length === 0) return null;

    return dias
      .filter((d: any) => !!d?.AbsenceDate)
      .map((d: any) => ({
        date: d.AbsenceDate,
        duration: d.Duration === 0.5 ? 0.5 : 1,
        turno: this._mapearTurno(d.type)
      }))
      .sort((a: any, b: any) => a.date.localeCompare(b.date));
  }

  /**
   * Traduce el turno que envia el API ("Matutino" / "Vespertino" / "Completo")
   * al valor interno que maneja el componente. Devuelve null para dia completo.
   */
  private _mapearTurno(tipo: any): 'matutino' | 'vespertino' | null {
    const valor = (tipo ?? '').toString().toLowerCase().trim();
    if (valor.includes('matutino')) return 'matutino';
    if (valor.includes('vespertino')) return 'vespertino';
    return null;
  }

  /**
   * Arma la lista de dias actuales del resumen a partir del detalle de la
   * ausencia. El color del calendario no distingue matutino de vespertino,
   * por eso el detalle de cada dia se expone tambien como texto.
   */
  private _prepararResumenDeDias(dias: any[]): void {
    this.diasActuales = (dias ?? []).map((d: any) => ({
      fecha: new Date(d.date + 'T00:00:00'),
      descripcion: this._describirDia(d?.duration === 0.5, d?.turno ?? null),
      esMedioDia: d?.duration === 0.5
    }));
  }

  /**
   * Arma el texto descriptivo de un dia para el resumen: dia completo, o medio
   * dia indicando el turno cuando se conoce. Lo comparten las dos listas del
   * resumen, la de fechas actuales y la de fechas seleccionadas.
   */
  private _describirDia(esMedioDia: boolean, turno: 'matutino' | 'vespertino' | null): string {
    if (!esMedioDia) return 'Día completo';
    if (turno === 'matutino') return 'Medio día (Matutino)';
    if (turno === 'vespertino') return 'Medio día (Vespertino)';
    return 'Medio día';
  }

  /**
   * Recalcula la lista de dias seleccionados a partir del mapa de seleccion,
   * ordenados por fecha para que el usuario los lea en orden cronologico. Las
   * llaves del mapa vienen en formato YYYY-MM-DD, por lo que se comparan como
   * texto sin necesidad de convertirlas a Date.
   */
  private _actualizarDiasSeleccionados(): void {
    this.diasSeleccionados = Array.from(this.selectionMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([fecha, entrada]) => ({
        fecha: new Date(fecha + 'T00:00:00'),
        descripcion: this._describirDia(entrada.type === 'half', entrada.turno),
        esMedioDia: entrada.type === 'half'
      }));
  }

  /**
   * Indica si lo que el usuario tiene seleccionado es exactamente lo que ya
   * estaba agendado: mismas fechas, misma duracion y mismo turno en los medios
   * dias. Se usa para no permitir guardar un reagendado que no cambia nada.
   * Cuando el detalle no trajo el turno original (respuestas sin el arreglo
   * "days") no se puede afirmar que sean iguales y se responde que si hubo
   * cambio, para no bloquear un guardado valido.
   */
  private _laSeleccionEsIgualAlOriginal(): boolean {
    const dias: any[] = this.details?.dates ?? [];
    if (dias.length === 0 || dias.length !== this.selectionMap.size) return false;

    return dias.every((d: any) => {
      const entrada = this.selectionMap.get(d.date);
      if (!entrada) return false;

      const esMedioDiaOriginal = d?.duration === 0.5;
      if (esMedioDiaOriginal !== (entrada.type === 'half')) return false;

      // En un dia completo no hay turno que comparar.
      if (!esMedioDiaOriginal) return true;

      return !!d.turno && d.turno === entrada.turno;
    });
  }

  /**
   * Copia los dias del periodo original al mapa de seleccion y marca que hubo
   * cambios. Sirve para que el usuario pueda modificar solo el turno sin volver
   * a elegir las fechas: la seleccion arranca siendo identica a lo que ya tenia
   * agendado. No hace nada si el periodo aun no tiene dias cargados.
   */
  private _sembrarSeleccionConPeriodoOriginal(): void {
    const dias = this.details?.dates ?? [];
    if (dias.length === 0) return;

    this.selectionMap.clear();
    dias.forEach((d: any) => {
      if (d?.duration === 0.5) {
        this.selectionMap.set(d.date, { type: 'half', turno: d.turno ?? 'matutino' });
      } else {
        this.selectionMap.set(d.date, { type: 'full', turno: null });
      }
    });

    this.hasChangedSelection = true;
  }

  /**
   * Maneja el clic en un día del calendario. El primer clic descarta el periodo
   * original y arranca una selección nueva; a partir de ahí cada clic agrega el
   * día o lo quita si ya estaba elegido. La selección es libre: no se limita
   * por los días del periodo. La duración y el turno se definen aparte, en el
   * diálogo de configuración de medios días.
   */
  public handleDateSelect(event: any): void {
    const dateKey = this._coreDateToISO(event);

    const seleccion: Map<string, SeleccionDia> = this.hasChangedSelection
      ? new Map(this.selectionMap)
      : new Map<string, SeleccionDia>();

    // El calendario no limita cuantos dias se pueden marcar: el dia entra
    // siempre como dia completo y todavia puede volverse medio dia en el
    // dialogo, asi que aqui no se sabe cual sera el total definitivo. El
    // maximo del periodo se avisa con excedeDiasPermitidos y se hace cumplir
    // deshabilitando el boton Confirmar.
    if (seleccion.has(dateKey)) {
      seleccion.delete(dateKey);
    } else {
      seleccion.set(dateKey, { type: 'full', turno: null });
    }

    this.selectionMap = seleccion;
    this.hasChangedSelection = true;

    // Si la selección quedó idéntica a lo ya agendado no hay nada que
    // reagendar: se descarta para que Confirmar siga deshabilitado.
    if (this._laSeleccionEsIgualAlOriginal()) {
      this.selectionMap.clear();
      this.hasChangedSelection = false;
    }

    this._actualizarDiasSeleccionados();
  }

  /**
   * Abre el diálogo para configurar medios días. Si el usuario todavía no ha
   * tocado el calendario, primero siembra la selección con el periodo original
   * para que la lista muestre los días que ya tenía agendados y no aparezca
   * vacía. La fecha se guarda también como Date a medianoche local, porque el
   * pipe date interpreta las cadenas YYYY-MM-DD como UTC y en México correrían
   * un día.
   */
  public abrirConfigMediosDias(): void {
    if (!this.hasChangedSelection) {
      this._sembrarSeleccionConPeriodoOriginal();
    }

    this.diasConfigurables = Array.from(this.selectionMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([fecha, entrada]) => ({
        fecha,
        fechaVisible: new Date(fecha + 'T00:00:00'),
        esMedioDia: entrada.type === 'half',
        turno: entrada.turno === 'vespertino' ? 'v' as const : 'm' as const
      }));

    this.mostrarConfigMediosDias = true;
  }

  /**
   * Aplica al calendario lo capturado en el diálogo y lo cierra. Si el
   * resultado es idéntico al periodo original la selección se descarta, para
   * que no se pueda guardar un reagendado que no cambia nada.
   */
  public aplicarConfigMediosDias(): void {
    const actualizado = new Map<string, SeleccionDia>();
    this.diasConfigurables.forEach((dia) => {
      actualizado.set(dia.fecha, dia.esMedioDia
        ? { type: 'half', turno: dia.turno === 'v' ? 'vespertino' : 'matutino' }
        : { type: 'full', turno: null });
    });

    this.selectionMap = actualizado;
    this.hasChangedSelection = true;

    if (this._laSeleccionEsIgualAlOriginal()) {
      this.selectionMap.clear();
      this.hasChangedSelection = false;
    }

    this._actualizarDiasSeleccionados();
    this.mostrarConfigMediosDias = false;
  }

  /**
   * Cierra el diálogo descartando la copia de trabajo. Abrirlo pudo haber
   * sembrado la selección con el periodo original, así que si al cancelar la
   * selección sigue siendo la original se descarta, para que Confirmar no
   * quede habilitado sin que el usuario haya cambiado nada.
   */
  public cancelarConfigMediosDias(): void {
    if (this._laSeleccionEsIgualAlOriginal()) {
      this.selectionMap.clear();
      this.hasChangedSelection = false;
      this._actualizarDiasSeleccionados();
    }
    this.mostrarConfigMediosDias = false;
  }

  /**
   * Total de días que resultaría de aplicar lo capturado en el diálogo. Sirve
   * para mostrar el conteo en vivo mientras se marcan los medios días.
   */
  get totalDiasConfigurados(): number {
    return this.diasConfigurables.reduce(
      (total, dia) => total + (dia.esMedioDia ? 0.5 : 1), 0);
  }

  /**
   * Indica que la selección supera los días del periodo original. Puede pasar
   * porque los días entran como día completo y todavía no se marca cuáles
   * serán medio día; mientras esté en true no se permite confirmar.
   */
  get excedeDiasPermitidos(): boolean {
    return this.totalDays > this.maxDays;
  }

  /**
   * Suma la duracion de los dias de un mapa de seleccion: 0.5 por medio dia y 1
   * por dia completo. Recibe el mapa como parametro para poder validar el
   * maximo sobre una copia, antes de aplicar el cambio a la seleccion real.
   */
  private _sumarDuraciones(seleccion: Map<string, SeleccionDia>): number {
    let total = 0;
    seleccion.forEach((entrada) => {
      total += entrada.type === 'half' ? 0.5 : 1;
    });
    return total;
  }

  /**
   * Retorna la clase CSS para un día específico del calendario.
   */
  public getDayClass(date: any): string {
    const dateStr = this._formatToISO(date);

    // 1. Prioridad: Nueva Selección del Usuario
    if (this.hasChangedSelection) {
      const entry = this.selectionMap.get(dateStr);
      if (entry?.type === 'full') return 'day-full';
      if (entry?.type === 'half') return 'day-half';

      // Mostrar originales como "fantasmas" si no están seleccionados
      const originalInfo = this.details?.dates?.find((d: any) => d.date === dateStr);
      if (originalInfo) return 'day-ghost';
    }
    // 2. Estado Inicial: Datos del API
    else {
      const originalInfo = this.details?.dates?.find((d: any) => d.date === dateStr);
      if (originalInfo) {
        return originalInfo.duration === 0.5 ? 'day-half' : 'day-full';
      }
    }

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

  get totalDays(): number {
    if (this.hasChangedSelection) {
      return this._sumarDuraciones(this.selectionMap);
    }

    // Para las fechas originales del API
    let total = 0;
    this.details?.dates?.forEach((d: any) => {
      total += d.duration;
    });
    return total;
  }

  /**
   * Retorna una lista ordenada de fechas marcadas como medio día.
   */
  get halfDayDates(): Date[] {
    const dates: Date[] = [];
    if (this.hasChangedSelection) {
      Array.from(this.selectionMap.entries())
        .filter(([_date, entry]) => entry.type === 'half')
        .sort(([a], [b]) => a.localeCompare(b))
        .forEach(([date]) => dates.push(new Date(date + 'T00:00:00')));
    } else {
      this.details?.dates?.filter((d: any) => d.duration === 0.5)
        .forEach((d: any) => dates.push(new Date(d.date + 'T00:00:00')));
    }
    return dates;
  }

  get startDate(): Date | string | null {

    if (this.hasChangedSelection) {
      const keys = Array.from(this.selectionMap.keys()).sort();
      return keys.length > 0 ? new Date(keys[0] + 'T00:00:00') : null;
    }
    if (this.details?.dates?.length) {
      return new Date(this.details.dates[0].date + 'T00:00:00');
    }
    return null;
  }

  get endDate(): Date | string | null {
    if (this.hasChangedSelection) {
      const keys = Array.from(this.selectionMap.keys()).sort();
      return keys.length > 0 ? new Date(keys[keys.length - 1] + 'T00:00:00') : null;
    }
    if (this.details?.dates?.length) {
      return new Date(this.details.dates[this.details.dates.length - 1].date + 'T00:00:00');
    }
    return null;
  }

  public clearSelection(): void {
    this.selectionMap.clear();
    this.hasChangedSelection = false;
    this._actualizarDiasSeleccionados();
  }

  confirm(): void {
    if (!this.hasChangedSelection) {
      this.ref.close();
      return;
    }

    this.comments = '';
    this.confirmationService.confirm({
      key: 'reagendarConfirm',
      header: '¿Deseas confirmar la actualización de las fechas seleccionadas?',
      accept: () => {
        if (!this.comments.trim()) {
          this.toastService.show('Debes escribir el motivo del reagendado', 'warning');
          return;
        }

        this.isLoadingReagendado.set(true);

        const datesToSave = Array.from(this.selectionMap.entries()).map(([date, entry]) => {
          const isHalf = entry.type === 'half';
          return {
            date,
            duration: isHalf ? 0.5 : 1,
            tipo: isHalf ? (entry.turno === 'matutino' ? 'm' : 'v') : 'c',
            turno: isHalf ? (entry.turno === 'matutino' ? 'Matutino' : 'Vespertino') : 'Completo'
          };
        });

        // Solo el dueño reagenda sus vacaciones; el backend lo identifica por el token (RF3/RF4).
        const payload: any = {
          absenceId: this.absenceId,
          comments: this.comments.trim(),
          dates: datesToSave
        };

        this.vacacionesService.updateVacation(payload).subscribe({
          next: (response) => {
            this.isLoadingReagendado.set(false);
            const message = response.meta?.message || 'Vacaciones actualizadas correctamente';
            this.toastService.show(message, 'success');
            this.ref.close({ success: true, data: response.data });
          },
          error: (err) => {
            this.isLoadingReagendado.set(false);
            this.toastService.show(getUserMessage(err), 'error');
          }
        });
      }
    });
  }


  cancel(): void {
    this.ref.close();
  }
}


