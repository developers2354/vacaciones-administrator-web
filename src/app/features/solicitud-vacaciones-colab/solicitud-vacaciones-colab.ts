import { Component, computed, signal, inject, effect, untracked, DestroyRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { TagModule } from 'primeng/tag';
import { InputTextModule } from 'primeng/inputtext';
import { VacacionesAdminService } from '../../core/services/vacacionesadmin.service';
import { ToastService } from '../../layouts/components/general/toast.service';
import { empleadoDataSignal } from '../../core/signals/empleado-data.signal';
import { LoadingSpinnerComponent } from '../../shared/components/loading-spinner/loading-spinner.component';
import { VacationFilterComponent } from '../../shared/components/solicitudes-filter/solicitudes-filter.component';
import { SolicitudesFilterModel, INITIAL_FILTER, contarFiltros } from '../../shared/components/solicitudes-filter/solicitudes-filter.model';
import { of, Observable, Subscription } from 'rxjs';
import { switchMap } from 'rxjs/operators';
import { getUserMessage } from '../../core/utils/user-error-message.util';
import { numerosDePagina } from '../../core/utils/pagination.util';
import { EscalatedRequest } from '../../core/models/portal.model';
import { PopupComponent } from '../../shared/components/popup/popup.component';
import { managerIdEquipo, assignmentIdLider } from '../../core/signals/menu-role.signal';

@Component({
    selector: 'app-solicitud-vacaciones-colab',
    standalone: true,
    imports: [
        CommonModule,
        FormsModule,
        TagModule,
        InputTextModule,
        VacationFilterComponent,
        LoadingSpinnerComponent,
        PopupComponent
    ],
    templateUrl: './solicitud-vacaciones-colab.html',
    styleUrl: './solicitud-vacaciones-colab.scss'
})
export class SolicitudVacacionesColabPage {
    private vacacionesService = inject(VacacionesAdminService);
    private toastService = inject(ToastService);
    private router = inject(Router);

    searchText = '';
    filterPanelOpen = false;
    isLoading = signal(false);

    private readonly activeFilter = signal<SolicitudesFilterModel>(INITIAL_FILTER);
    readonly filtrosActivos = computed(() => contarFiltros(this.activeFilter()));
    readonly currentPage = signal(1);
    readonly pageSize = 10;

    // Traemos el equipo por lotes hasta agotarlo (el endpoint no filtra por estatus ni da total)
    private readonly BATCH_SIZE = 500;
    private readonly MAX_TEAM_SIZE = 10000; // tope de seguridad para evitar bucles excesivos

    // Lista COMPLETA de colaboradores con solicitud pendiente (enriquecida con foto)
    private allRequests = signal<any[]>([]);

    // Lista completa tras aplicar el buscador
    private searchFiltered = computed(() => {
        const search = this.searchText.toLowerCase().trim();
        const items = this.allRequests();
        if (!search) return items;
        return items.filter(r =>
            r.displayName?.toLowerCase().includes(search) ||
            r.workerNumber?.includes(search)
        );
    });

    // Total de pendientes (tras búsqueda) para calcular el paginado
    public totalRecords = computed(() => this.searchFiltered().length);

    totalPages = computed(() => Math.max(1, Math.ceil(this.totalRecords() / this.pageSize)));

    // Solo los 10 de la página actual (paginado en cliente)
    filteredRequests = computed(() => {
        const start = (this.currentPage() - 1) * this.pageSize;
        return this.searchFiltered().slice(start, start + this.pageSize);
    });

    pageNumbers = computed(() => numerosDePagina(this.currentPage(), this.totalPages()));

    constructor() {
        // Nota: NO dependemos de currentPage aquí; cambiar de página solo re-corta (computed),
        // no vuelve a consultar el API.
        // Al cambiar de papel (gerente ↔ suplente) el filtro del otro equipo deja de aplicar.
        effect(() => {
            managerIdEquipo();
            untracked(() => {
                this.activeFilter.set(INITIAL_FILTER);
                this.currentPage.set(1);
            });
        });
        effect(() => {
            managerIdEquipo();
            this.activeFilter();
            untracked(() => this._cargarTeamData());
        });
        // RF27: solicitudes de suplentes de mis reportes directos (yo soy su N+2)
        effect(() => {
            assignmentIdLider();
            untracked(() => this._cargarEscaladas());
        });
        // Fotos diferidas: solo las de la página visible, al cambiar los colaboradores mostrados.
        effect(() => {
            const ids = this.idsVisibles();
            untracked(() => this._cargarFotos(ids ? ids.split(',') : []));
        });
        inject(DestroyRef).onDestroy(() => {
            this.fotosSub?.unsubscribe();
            this.escaladaFotosSub?.unsubscribe();
        });
    }

    /** personIds de la página visible; string para no re-disparar cuando solo llega una foto. */
    private idsVisibles = computed(() => this.filteredRequests().map(r => String(r.personId ?? '')).join(','));

    /** Descarga diferida de fotos (se cancela al cambiar de página, recargar o salir). */
    private fotosSub?: Subscription;

    private _cargarFotos(personIds: string[]): void {
        this.fotosSub?.unsubscribe();
        this.fotosSub = this.vacacionesService.cargarFotos(personIds).subscribe(({ personId, url }) => {
            if (!url) return;
            this.allRequests.update(list =>
                list.map(r => String(r.personId) === personId ? { ...r, avatar: url } : r));
        });
    }

    // ── RF27: solicitudes escaladas al N+2 ─────────────────────────────────────
    escaladas = signal<EscalatedRequest[]>([]);
    escaladasLoading = signal(false);
    escaladaEnAccion = signal<string | null>(null);
    /** Fotos de los solicitantes escalados, por personId. */
    escaladaFotos = signal<Record<string, string>>({});
    private escaladaFotosSub?: Subscription;
    rechazoEscalada: EscalatedRequest | null = null;
    rechazoObservaciones = '';

    private _cargarFotosEscaladas(list: EscalatedRequest[]): void {
        this.escaladaFotosSub?.unsubscribe();
        const ids = [...new Set(list.map(e => String(e.employeePersonId)).filter(Boolean))];
        if (ids.length === 0) return;
        this.escaladaFotosSub = this.vacacionesService.cargarFotos(ids).subscribe(({ personId, url }) => {
            if (url) this.escaladaFotos.update(fotos => ({ ...fotos, [personId]: url }));
        });
    }

    escaladaIniciales(e: EscalatedRequest): string {
        return this._getInitials(e.employeeName);
    }

    private _cargarEscaladas(): void {
        const assignmentId = assignmentIdLider();
        if (!assignmentId) {
            this.escaladas.set([]);
            return;
        }
        this.escaladasLoading.set(true);
        this.vacacionesService.getEscalatedRequests(assignmentId).subscribe({
            next: list => {
                this.escaladas.set(list);
                this.escaladasLoading.set(false);
                this._cargarFotosEscaladas(list);
            },
            error: () => {
                // No bloquea la pantalla principal: si falla, la sección simplemente no aparece.
                this.escaladas.set([]);
                this.escaladasLoading.set(false);
            }
        });
    }

    aprobarEscalada(item: EscalatedRequest): void {
        this._accionEscalada(item, 'APPROVE', '');
    }

    pedirRechazoEscalada(item: EscalatedRequest): void {
        this.rechazoEscalada = item;
        this.rechazoObservaciones = '';
    }

    cancelarRechazoEscalada(): void {
        this.rechazoEscalada = null;
        this.rechazoObservaciones = '';
    }

    confirmarRechazoEscalada(): void {
        if (!this.rechazoEscalada) return;
        const item = this.rechazoEscalada;
        this.rechazoEscalada = null;
        this._accionEscalada(item, 'REJECT', this.rechazoObservaciones);
    }

    /**
     * El N+2 aprueba o rechaza; el backend verifica el escalamiento (RF27), firma en Oracle con el
     * jefe directo y registra como "autorizo" al usuario de la sesión.
     */
    private _accionEscalada(item: EscalatedRequest, action: 'APPROVE' | 'REJECT', observaciones: string): void {
        const profile = empleadoDataSignal();
        if (!profile || this.escaladaEnAccion()) return;
        const nombre = profile.name ?? profile.displayName ?? '';
        const comments = action === 'APPROVE'
            ? `Vacacion aceptada por ${nombre} (jefe de ${item.managerName}), por escalamiento de suplente`
            : (observaciones?.trim() || `Vacacion rechazada por ${nombre} (jefe de ${item.managerName})`);
        this.escaladaEnAccion.set(item.absenceId);
        this.vacacionesService.vacationAction({
            absenceId: item.absenceId,
            action,
            comments
        }).subscribe({
            next: res => {
                this.escaladaEnAccion.set(null);
                this.escaladas.update(list => list.filter(e => e.absenceId !== item.absenceId));
                const msg = res?.data?.message ?? (action === 'APPROVE' ? 'Solicitud aprobada correctamente' : 'Solicitud rechazada correctamente');
                this.toastService.show(msg, 'success');
            },
            error: err => {
                this.escaladaEnAccion.set(null);
                this.toastService.show(getUserMessage(err), 'error');
            }
        });
    }

    goToPage(page: number): void {
        this.currentPage.set(Math.max(1, Math.min(page, this.totalPages())));
    }

    prevPage(): void { this.goToPage(this.currentPage() - 1); }
    nextPage(): void { this.goToPage(this.currentPage() + 1); }

    toggleFilterPanel(): void { this.filterPanelOpen = !this.filterPanelOpen; }

    onFilterApply(filter: SolicitudesFilterModel): void {
        this.currentPage.set(1);
        this.activeFilter.set({ ...filter });
        this.filterPanelOpen = false;
    }

    verDetalle(emp: any): void {
        this.router.navigate(['/solicitud-vacaciones-colab-detalle', emp.workerNumber], {
            state: { employee: emp }
        });
    }

    private _cargarTeamData(): void {
        const managerId = managerIdEquipo();
        if (!managerId) {
            console.warn('[SolicitudVacacionesColab] El usuario no es Manager ni Sustituto');
            return;
        }

        const f = this.activeFilter();

        const filters: any = {
            month: f.month ?? undefined,
            year: f.year ?? undefined,
            query: f.nombreEmpleado || undefined
        };

        if (f.equipos && f.equipos !== '-1') {
            filters.departmentId = f.equipos;
        }

        let managerIdToSend = '';
        if (!f.equipos || f.equipos === '-1') {
            managerIdToSend = managerId;
        }

        this.isLoading.set(true);
        // Traemos TODO el equipo por lotes y filtramos/paginamos en el cliente
        this._fetchAllTeam(managerIdToSend, filters).subscribe({
            next: (allTeam: any[]) => {
                // Solo colaboradores con solicitud pendiente
                // RF27: nadie ve (ni aprueba) su propia solicitud; la de un suplente se escala al N+2.
                const pendientes = allTeam.filter((m: any) =>
                    m.nomEstatus === 'Pendiente' && String(m.personId ?? '') !== String(empleadoDataSignal()?.personId ?? ''));

                if (pendientes.length === 0) {
                    this.allRequests.set([]);
                    this.currentPage.set(1);
                    this.isLoading.set(false);
                    return;
                }

                // Se pinta de inmediato con iniciales; las fotos de la página visible llegan después.
                this.allRequests.set(pendientes.map((member: any) => ({
                    ...member,
                    avatar: null,
                    initials: this._getInitials(member.displayName)
                })));
                // Si la página actual quedó fuera de rango tras recargar, volver a la 1
                if (this.currentPage() > this.totalPages()) {
                    this.currentPage.set(1);
                }
                this.isLoading.set(false);
            },
            error: (err) => {
                this.isLoading.set(false);
                this.toastService.show(getUserMessage(err), 'error');
            }
        });
    }

    private _fetchAllTeam(managerId: string, filters: any, offset = 0, acc: any[] = []): Observable<any[]> {
        return this.vacacionesService.getTeamData(managerId, this.BATCH_SIZE, offset, filters).pipe(
            switchMap(resp => {
                const batch: any[] = resp?.data?.response || [];
                const combined = acc.concat(batch);
                // Si el lote vino completo, puede haber más páginas; seguimos hasta el tope de seguridad
                if (batch.length === this.BATCH_SIZE && combined.length < this.MAX_TEAM_SIZE) {
                    return this._fetchAllTeam(managerId, filters, offset + this.BATCH_SIZE, combined);
                }
                return of(combined);
            })
        );
    }

    private _getInitials(name: string): string {
        if (!name) return '';
        const parts = name.trim().split(/\s+/);
        const first = parts[0]?.charAt(0) ?? '';
        const last = parts.length >= 3 ? parts[2].charAt(0) : (parts[1]?.charAt(0) ?? '');
        return (first + last).toUpperCase();
    }
}
