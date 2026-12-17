import { Component, EventEmitter, Output, ViewEncapsulation, forwardRef, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ControlValueAccessor, NG_VALUE_ACCESSOR, FormsModule } from '@angular/forms';
import { DatePickerModule } from 'primeng/datepicker';
import { SelectModule } from 'primeng/select';
import { PrimeNG } from 'primeng/config';
import { inject } from '@angular/core';

/**
 * Calendario compartido con formato unificado para toda la aplicación.
 * Soporta selección simple o por rango.
 */
@Component({
    selector: 'app-calendar',
    standalone: true,
    imports: [CommonModule, FormsModule, DatePickerModule, SelectModule],
    templateUrl: './calendar.component.html',
    styleUrl: './calendar.component.scss',
    encapsulation: ViewEncapsulation.None,
    providers: [
        {
            provide: NG_VALUE_ACCESSOR,
            useExisting: forwardRef(() => CalendarComponent),
            multi: true
        }
    ]
})
export class CalendarComponent implements ControlValueAccessor {
    @Input() selectionMode: 'single' | 'range' = 'single';
    @Input() numberOfMonths = 2;
    @Input() dateFormat = 'dd/mm/yy';
    @Input() set disabled(value: boolean) { this._disabled = value ?? false; }
    get disabled(): boolean { return this._disabled; }
    @Input() lockNavigation = false;
    @Input() minDate: Date | undefined;
    @Input() maxDate: Date | undefined;
    @Input() disabledDates: Date[] = [];
    @Output() valueChange = new EventEmitter<Date | Date[] | undefined>();

    private primeng = inject(PrimeNG);

    constructor() {
        this.primeng.setTranslation({
            dayNames: ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"],
            dayNamesShort: ["dom", "lun", "mar", "mie", "jue", "vie", "sab"],
            dayNamesMin: ["Do", "Lu", "Ma", "Mi", "Ju", "Vi", "Sa"],
            monthNames: ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"],
            monthNamesShort: ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"],
            firstDayOfWeek: 1,
            today: 'Hoy',
            clear: 'Limpiar'
        });
    }

    value: Date | Date[] | undefined;
    private _disabled = false;
    private onChange: (value: Date | Date[] | undefined) => void = () => {};
    private onTouched: () => void = () => {};

    writeValue(value: Date | Date[] | undefined): void {
        this.value = value;
    }

    registerOnChange(fn: (value: Date | Date[] | undefined) => void): void {
        this.onChange = fn;
    }

    registerOnTouched(fn: () => void): void {
        this.onTouched = fn;
    }

    setDisabledState(isDisabled: boolean): void {
        this._disabled = isDisabled ?? false;
    }

    onValueChange(value: Date | Date[] | undefined): void {
        this.value = value;
        this.onChange(value);
        this.onTouched();
        this.valueChange.emit(value);
    }
}
