import { Component, ElementRef, OnDestroy, OnInit, ViewChild, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { TagModule } from 'primeng/tag';
import { EstatusTagComponent } from '../../../../shared/components/estatus-tag/estatus-tag.component';
import { CheckboxModule } from 'primeng/checkbox';
import { TextareaModule } from 'primeng/textarea';
import { ToggleSwitchModule } from 'primeng/toggleswitch';
import { RadioButtonModule } from 'primeng/radiobutton';
import { DatePickerModule } from 'primeng/datepicker';
import { DialogService, DynamicDialogRef } from 'primeng/dynamicdialog';
import { VacacionesService } from '../../../../core/services/vacaciones.service';
import { ToastService } from '../../../../layouts/components/general/toast.service';
import { LoadingSpinnerComponent } from '../../../../shared/components/loading-spinner/loading-spinner.component';
import { PopupComponent } from '../../../../shared/components/popup/popup.component';
import { empleadoDataSignal } from '../../../../core/signals/empleado-data.signal';
import { VacacionesAdminService } from '../../../../core/services/vacacionesadmin.service';
import { catchError } from 'rxjs/operators';
import { of, forkJoin } from 'rxjs';
import { getUserMessage } from '../../../../core/utils/user-error-message.util';
import { observeWidthEm, mesesQueCaben } from '../../../../core/utils/resize.util';
import { comoSuplente, managerIdEquipo } from '../../../../core/signals/menu-role.signal';

export interface VacationPeriod {
    fec_ini: string;
    fec_fin: string;
    idu_folio: string;
    num_dias: string;
    idu_estatus: number;
    nom_estatus: string;
    des_estatus: string;
    color: string;
    colorletra: string;
    idu_marca: number;
    ver_marca?: { num_empmarca: number; nom_empmarca: string; fotoperfil: string }[];
    tipo: string;
    turno: string;
    absenceType: string;
    localStatus: string | null;
}

@Component({
    selector: 'app-detalle-solicitud',
    standalone: true,
    imports: [
        CommonModule,
        FormsModule,
        TagModule,
        EstatusTagComponent,
        CheckboxModule,
        TextareaModule,
        ToggleSwitchModule,
        RadioButtonModule,
        DatePickerModule,
        LoadingSpinnerComponent,
        PopupComponent
    ],
    templateUrl: './detalle-solicitud.component.html',
    styleUrl: './detalle-solicitud.component.scss'
})
export class DetalleSolicitudComponent implements OnInit, OnDestroy {
    /** Meses del calendario de empalmes: 2 si caben en el popup, 1 si no. */
    public readonly mesesEmpalmes = signal(2);
    private dejarDeObservarEmpalmes?: () => void;

    @ViewChild('empalmesCal') set empalmesCal(ref: ElementRef<HTMLElement> | undefined) {
        this.dejarDeObservarEmpalmes?.();
        this.dejarDeObservarEmpalmes = ref
            ? observeWidthEm(ref.nativeElement, ancho => this.mesesEmpalmes.set(mesesQueCaben(ancho)))
            : undefined;
    }

    ngOnDestroy(): void {
        this.dejarDeObservarEmpalmes?.();
    }

    private vacacionesService = inject(VacacionesService);
    private vacacionesAdminService = inject(VacacionesAdminService);
    private toastService = inject(ToastService);
    private router = inject(Router);
    private dialogService = inject(DialogService);
    private ref: DynamicDialogRef | undefined | null;

    employee: any = null;
    isLoading = signal(false);

    // Saldos
    daysSeniority       = '0';
    daysExtra           = '0';
    daysPendingLastYear = '0';
    daysAvailable       = '0';
    daysTotalVacations  = '0';
    daysDirectivo       = '0';

    get isDirectivo(): boolean {
        return this.employee?.employeeCategory === 'Directivos';
    }

    // Periodos agendados
    scheduleItems = signal<VacationPeriod[]>([]);

    // Selección múltiple
    private _selectedFolios = signal<Set<string>>(new Set());

    readonly selectedCount = computed(() => this._selectedFolios().size);

    readonly allSelected = computed(() => {
        const pending = this.scheduleItems().filter(i => !i.localStatus);
        return pending.length > 0 && pending.every(i => this._selectedFolios().has(i.idu_folio));
    });


    isSelected(item: VacationPeriod): boolean {
        return this._selectedFolios().has(item.idu_folio);
    }

    toggleSelectAll(): void {
        if (this.allSelected()) {
            this._selectedFolios.set(new Set());
        } else {
            const pending = this.scheduleItems().filter(i => !i.localStatus).map(i => i.idu_folio);
            this._selectedFolios.set(new Set(pending));
        }
    }

    toggleItem(item: VacationPeriod): void {
        this._selectedFolios.update(set => {
            const next = new Set(set);
            next.has(item.idu_folio) ? next.delete(item.idu_folio) : next.add(item.idu_folio);
            return next;
        });
    }

    /**
     * Calcula la duración correcta considerando medios días.
     * Si num_dias es "0" pero el tipo es "m" o "v", es un medio día (0.5).
     */
    getFormattedDuration(item: VacationPeriod): string {
        const numDias = parseFloat(item.num_dias?.toString() || '0');

        // Si num_dias es 0 y tipo es matutino/vespertino, es medio día
        if (numDias === 0) {
            const tipo = item.tipo?.toString().toUpperCase().trim() || '';
            if (tipo === 'M' || tipo === 'V' || tipo.includes('MAT') || tipo.includes('VESP')) {
                return '0.5 día(s)';
            }
        }

        return `${item.num_dias} día(s)`;
    }

    // ── Popup state ────────────────────────────────────────────────────────────

    aprobarConfirmVisible = false;
    rechazarDialogVisible = false;
    rechazarObservaciones = '';

    ngOnInit(): void {
        this.employee = history.state?.employee;
        if (!this.employee) {
            this.router.navigate(['/solicitud-vacaciones-colab']);
            return;
        }
        this._cargarDetalle();
    }

    goBack(): void {
        this.router.navigate(['/solicitud-vacaciones-colab']);
    }

    // ── Acciones de selección ──────────────────────────────────────────────────

    onAprobarSeleccion(): void {
        this.aprobarConfirmVisible = true;
    }

    onAprobarConfirm(): void {
        const folios = Array.from(this._selectedFolios());
        const profile = empleadoDataSignal();
        if (!profile) return;

        const managerName = profile.name ?? profile.displayName ?? '';
        const comments = comoSuplente()
            ? `Vacacion aceptada por el sustituto ${managerName}`
            : `Vacacion aceptada por el gerente ${managerName}`;

        const calls = folios.map(folio =>
            this.vacacionesAdminService.vacationAction({ absenceId: folio, action: 'APPROVE', comments })
        );

        this.isLoading.set(true);
        this.aprobarConfirmVisible = false;

        forkJoin(calls).subscribe({
            next: (results: any[]) => {
                const accepted = results.find(r => r?.data?.status === 'ACCEPTED');
                const msg = accepted?.data?.message ?? 'Solicitud(es) aprobada(s) correctamente';
                const folioSet = new Set(folios);
                this.scheduleItems.update(items =>
                    items.map(i => folioSet.has(i.idu_folio) ? { ...i, localStatus: 'Aprobado' } : i)
                );
                this._selectedFolios.set(new Set());
                this.isLoading.set(false);
                this.toastService.show(msg, 'success');
            },
            error: (err) => {
                this.isLoading.set(false);
                this._handleActionError(err);
            }
        });
    }

    onAprobarCancel(): void {
        this.aprobarConfirmVisible = false;
    }

    onRechazarSeleccion(): void {
        this.rechazarObservaciones = '';
        this.rechazarDialogVisible = true;
    }

    onRechazarSave(): void {
        const folios = Array.from(this._selectedFolios());
        if (!empleadoDataSignal()) return;

        const calls = folios.map(folio =>
            this.vacacionesAdminService.vacationAction({ absenceId: folio, action: 'REJECT', comments: this.rechazarObservaciones })
        );

        this.isLoading.set(true);
        this.rechazarDialogVisible = false;

        forkJoin(calls).subscribe({
            next: (results: any[]) => {
                const accepted = results.find(r => r?.data?.status === 'ACCEPTED');
                const msg = accepted?.data?.message ?? 'Solicitud(es) rechazada(s) correctamente';
                const folioSet = new Set(folios);
                this.scheduleItems.update(items =>
                    items.map(i => folioSet.has(i.idu_folio) ? { ...i, localStatus: 'Rechazado' } : i)
                );
                this._selectedFolios.set(new Set());
                this.isLoading.set(false);
                this.rechazarObservaciones = '';
                this.toastService.show(msg, 'success');
            },
            error: (err) => {
                this.isLoading.set(false);
                this._handleActionError(err);
            }
        });
    }

    onRechazarCancel(): void {
        this.rechazarDialogVisible = false;
        this.rechazarObservaciones = '';
    }

    private _handleActionError(err: any): void {
        this.toastService.show(getUserMessage(err), 'error');
    }

    // RF3/RF4: el jefe o suplente ya no reagenda vacaciones del colaborador; solo aprueba o rechaza.

    // ── Popup Empalmados ───────────────────────────────────────────────────────

    empalmadosVisible  = false;
    empalmadosLoading  = false;
    activeEmpalmadoItem: VacationPeriod | null = null;
    empalmadoCalendarRange: Date[] = [];
    empalmadosEmpalmes: any[] = [];
    empalmadoVerdeDates = new Set<string>();
    empalmadoRojoDates  = new Set<string>();

    openEmpalmados(item: VacationPeriod): void {
        this.activeEmpalmadoItem = item;
        this.empalmadoCalendarRange = [];
        this.empalmadosEmpalmes = [];
        this.empalmadoVerdeDates = new Set();
        this.empalmadoRojoDates  = new Set();
        this.empalmadosVisible = true;
        this._cargarVacationDetails(item);
    }

    private _cargarVacationDetails(item: VacationPeriod): void {
        const { personId, assignmentId, legalEntityId } = this.employee;
        const managerId = this._getManagerId();
        if (!managerId) return;

        this.empalmadosLoading = true;

        this.vacacionesAdminService.getVacationDetails({
            absenceId: item.idu_folio,
            personId,
            managerId,
            assignmentId,
            legalEntityId,
            role: 'MANAGER'
        }).pipe(catchError(() => of(null))).subscribe({
            next: (res) => {
                const data = res?.data?.response;
                if (data) {
                    this.empalmadosEmpalmes = data.empalmes || [];

                    const verde = new Set<string>();
                    const rojo  = new Set<string>();

                    (data.detalle || []).forEach((d: any) => {
                        this._expandDateRange(d.fec_ini, d.fec_fin).forEach(s => verde.add(s));
                    });
                    this.empalmadosEmpalmes.forEach((e: any) => {
                        this._expandDateRange(e.fec_ini, e.fec_fin).forEach(s => rojo.add(s));
                    });

                    this.empalmadoVerdeDates = verde;
                    this.empalmadoRojoDates  = rojo;

                    // Centrar calendario en el período del detalle
                    const detalle = data.detalle || [];
                    if (detalle.length) {
                        const parseLocal = (s: string): Date => {
                            const [y, m, d] = this._normalizeDateStr(s).split('-').map(Number);
                            return new Date(y, m - 1, d);
                        };
                        const start = parseLocal(detalle[0].fec_ini);
                        const end   = parseLocal(detalle[detalle.length - 1].fec_fin);
                        this.empalmadoCalendarRange = (!isNaN(start.getTime()) && !isNaN(end.getTime())) ? [start, end] : [];
                    }
                }
                this.empalmadosLoading = false;
            },
            error: (err) => {
                this.empalmadosLoading = false;
                this.toastService.show(getUserMessage(err), 'error');
            }
        });
    }

    isEmpalmadoDiaVerde(meta: unknown): boolean {
        return this.empalmadoVerdeDates.has(this._metaToDateStr(meta));
    }

    isEmpalmadoDiaRojo(meta: unknown): boolean {
        return this.empalmadoRojoDates.has(this._metaToDateStr(meta));
    }

    private _metaToDateStr(meta: unknown): string {
        const d = this.getDateFromMeta(meta as any);
        const y = d.getFullYear();
        const m = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        return `${y}-${m}-${day}`;
    }

    private _normalizeDateStr(dateStr: string): string {
        if (!dateStr) return '';
        const parts = dateStr.split('-');
        if (parts.length !== 3) return dateStr;
        return parts[0].length === 4 ? dateStr : `${parts[2]}-${parts[1]}-${parts[0]}`;
    }

    private _expandDateRange(fecIni: string, fecFin: string): string[] {
        const parseLocal = (dateStr: string): Date => {
            const [y, m, d] = this._normalizeDateStr(dateStr).split('-').map(Number);
            return new Date(y, m - 1, d);
        };
        const start = parseLocal(fecIni);
        const end   = parseLocal(fecFin);
        const days: string[] = [];
        if (isNaN(start.getTime()) || isNaN(end.getTime())) return days;
        const cur = new Date(start);
        while (cur <= end) {
            const y = cur.getFullYear();
            const m = String(cur.getMonth() + 1).padStart(2, '0');
            const d = String(cur.getDate()).padStart(2, '0');
            days.push(`${y}-${m}-${d}`);
            cur.setDate(cur.getDate() + 1);
        }
        return days;
    }

    private getDateFromMeta(meta: unknown): Date {
        if (meta instanceof Date) return new Date(meta.getFullYear(), meta.getMonth(), meta.getDate());
        const d = meta as { day?: number; month?: number; year?: number; date?: Date };
        if (d.date instanceof Date) return new Date(d.date.getFullYear(), d.date.getMonth(), d.date.getDate());
        const year = d.year ?? 0;
        const day = d.day ?? 1;
        // PrimeNG 21 pTemplate pasa month en base-0 (0=enero, 4=mayo, 5=junio)
        const month = d.month ?? 0;
        return new Date(year, month, day);
    }

    // ── Data loading ───────────────────────────────────────────────────────────

    private _getManagerId(): string {
        return managerIdEquipo();
    }

    private _cargarDetalle(): void {
        const { personId, assignmentId, legalEntityId } = this.employee;
        if (!personId || !assignmentId || !legalEntityId) {
            this.toastService.show('Faltan datos del colaborador para cargar el detalle', 'error');
            return;
        }

        const managerId = this._getManagerId();
        if (!managerId) {
            this.toastService.show('No se pudo obtener el ID del gerente', 'error');
            return;
        }

        this.isLoading.set(true);

        this.vacacionesService.getVacationSummary({ personId, assignmentId, legalEntityId, managerId }).pipe(
            catchError(() => of(null))
        ).subscribe({
            next: (res) => {
                const summary = res?.data?.response;
                if (summary) {
                    this.daysSeniority        = summary.num_decision        ?? '0';
                    this.daysExtra            = summary.num_adicionales      ?? '0';
                    this.daysPendingLastYear  = summary.num_decisionanterior ?? '0';
                    this.daysAvailable        = summary.num_diasvacaciones   ?? '0';
                    this.daysTotalVacations   = summary.num_totalvacaciones  ?? '0';
                    this.daysDirectivo        = summary.num_diasdirectivos   ?? '0';

                    // Se conservan las etiquetas locales (Aprobado / Rechazado /
                    // Reagendado) que ya se marcaron en la sesion, porque el API
                    // no las devuelve y se perderian al recargar.
                    const estatusPrevios = new Map<string, string | null>(
                        this.scheduleItems().map(i => [i.idu_folio, i.localStatus])
                    );
                    const periodos: VacationPeriod[] = (summary.periodos || [])
                        .filter((p: any) => p.nom_estatus === 'Pendiente')
                        .map((p: any) => ({ ...p, localStatus: estatusPrevios.get(p.idu_folio) ?? null }));
                    this.scheduleItems.set(periodos);
                }
                this.isLoading.set(false);
            },
            error: (err) => {
                this.isLoading.set(false);
                this.toastService.show(getUserMessage(err), 'error');
            }
        });
    }
}
