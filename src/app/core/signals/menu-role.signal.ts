import { computed, signal } from '@angular/core';
import { empleadoDataSignal } from './empleado-data.signal';

export type UserRole = 'collab' | 'admin';
export type ActiveView = 'vacaciones' | 'lider';

// Estado privado
// Default seguro: ante la duda no se otorgan privilegios de admin.
// El rol real se deriva de empleadoData (ver VacacionesService).
const _currentRole = signal<UserRole>('collab');
const _activeView = signal<ActiveView>('vacaciones');

// Selectores públicos (solo lectura)
export const currentRole = _currentRole.asReadonly();
export const activeView = _activeView.asReadonly();

/** Roles efectivos del usuario de la sesión, tal como los entrega GET /employee/{num} (igual que Colaborapp). */
export type RolUsuario = 'COLABORADOR' | 'LIDER' | 'SUPLENTE' | 'ADMIN_PERSONAL' | 'LIQUIDACIONES';

export const roles = computed<RolUsuario[]>(() => {
    const r = empleadoDataSignal()?.roles;
    return Array.isArray(r) ? r : [];
});
export const isLider = computed(() => roles().includes('LIDER'));
export const isSuplente = computed(() => roles().includes('SUPLENTE'));
/** Tiene los dos papeles de gestión: debe elegir con cuál trabaja (igual que Colaborapp). */
export const tieneAmbosPapeles = computed(() => isLider() && isSuplente());

/** Papel de gestión activo. Toda pantalla de líder decide el equipo con él, nunca con isLider/isSuplente. */
export type PapelGestion = 'LIDER' | 'SUPLENTE';
const PAPEL_KEY = 'vac-papel-gestion';
const _papelElegido = signal<PapelGestion | null>(sessionStorage.getItem(PAPEL_KEY) as PapelGestion | null);

export const papelGestion = computed<PapelGestion | null>(() => {
    const elegido = _papelElegido();
    if (elegido === 'LIDER' && isLider()) return 'LIDER';
    if (elegido === 'SUPLENTE' && isSuplente()) return 'SUPLENTE';
    if (isLider()) return 'LIDER';
    return isSuplente() ? 'SUPLENTE' : null;
});

export function setPapelGestion(papel: PapelGestion): void {
    sessionStorage.setItem(PAPEL_KEY, papel);
    _papelElegido.set(papel);
}

/** Actúa como suplente: ve y atiende al equipo del gerente al que suple. */
export const comoSuplente = computed(() => papelGestion() === 'SUPLENTE');

/** Gerente cuyo equipo se consulta según el papel activo (strings: solo notifica cambios reales). */
const _equipoPersonId = computed(() => {
    const d = empleadoDataSignal();
    const papel = papelGestion();
    if (papel === 'LIDER') return String(d?.personId ?? '');
    if (papel === 'SUPLENTE') return String(d?.personIdGerente ?? '');
    return '';
});
const _equipoAssignmentId = computed(() => {
    const d = empleadoDataSignal();
    const papel = papelGestion();
    if (papel === 'LIDER') return String(d?.assignmentId ?? '');
    if (papel === 'SUPLENTE') return String(d?.assignmentIdGerente ?? '');
    return '';
});
export const equipoGerente = computed(() => ({ personId: _equipoPersonId(), assignmentId: _equipoAssignmentId() }));

/** personId del gerente cuyo equipo se consulta. */
export const managerIdEquipo = _equipoPersonId;

/** assignmentId del líder (solicitudes escaladas RF27); vacío si no actúa como líder. */
export const assignmentIdLider = computed(() =>
    papelGestion() === 'LIDER' ? String(empleadoDataSignal()?.assignmentId ?? '') : '');

/** Etiqueta de la vista de gestión según el papel activo. */
export const etiquetaVistaLider = computed(() =>
    comoSuplente() ? 'Vista de suplente' : 'Vista de líder');

// Acciones
export function setRole(role: UserRole): void {
    _currentRole.set(role);
    // Si bajamos a collab, forzamos la vista de vacaciones
    if (role === 'collab') {
        _activeView.set('vacaciones');
    }
}

export function setActiveView(view: ActiveView): void {
    _activeView.set(view);
}

export function toggleRole(): void {
    const nextRole = _currentRole() === 'admin' ? 'collab' : 'admin';
    setRole(nextRole);
}
