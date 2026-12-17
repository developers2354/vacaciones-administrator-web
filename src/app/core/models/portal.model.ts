import { PortalPermission } from '../signals/portal-access.signal';

/** Registro de portal_permisos (GET /portal/permissions y PUT/DELETE). */
export interface PortalPermissionRecord {
  numEmpleado: string;
  personId: string | null;
  nombrePersona: string | null;
  rol: string;
  puedeVerBajas: boolean;
  status: boolean;
  otorgadoPor: string | null;
  fechaAlta: string | null;
  updatedAt: string | null;
  permisos: PortalPermission[];
}

/** RF27: solicitud pendiente de un suplente, escalada al jefe de su jefe (GET /vacations/escalated). */
export interface EscalatedRequest {
  absenceId: string;
  absenceType: string;
  startDate: string;
  endDate: string;
  duration: number;
  comments?: string;
  employeePersonId: string;
  employeeNumber: string;
  employeeName: string;
  /** Jefe directo del solicitante (N+1): es el aprobador en Oracle. */
  managerPersonId: string;
  managerName: string;
}

/** Metadata del PDF de lineamientos (GET /guidelines/metadata → data.response.documento). */
export interface GuidelinesMetadata {
  existe: boolean;
  nombreArchivo?: string;
  tamanoBytes?: number;
  sha256?: string;
  version?: number;
  actualizadoPor?: string;
  actualizadoEn?: string;
}

/** Roles que se pueden otorgar desde la pantalla "Permisos del portal". */
export type PortalRol = 'LIQUIDACIONES' | 'ADMIN_PERSONAL';

/**
 * Body de PUT /portal/permissions/{numEmpleado}.
 * La pantalla siempre manda puedeVerBajas=true: Liquidaciones sin reporte de bajas no tendría
 * ningún acceso y con ADMIN_PERSONAL el backend lo fuerza de todos modos. El nombre y el personId los
 * resuelve el backend en Oracle, por eso ya no se envían.
 */
export interface PortalPermissionInput {
  rol: PortalRol;
  puedeVerBajas: boolean;
}

/** Colaborador encontrado en Oracle (GET /portal/workers/{numEmpleado} → data.response.colaborador). */
export interface PortalWorkerLookup {
  numEmpleado: string;
  personId: string | null;
  nombre: string | null;
  departamento: string | null;
  puesto: string | null;
  /** true si es el usuario de la sesión (no puede modificarse a sí mismo). */
  esUsuarioActual: boolean;
  /** Permiso activo que ya tiene (rol y permisos efectivos), o null. */
  permisoActual: { rol: string; permisos: PortalPermission[] } | null;
}

/** Funcionalidad global (GET /portal/feature-flags → data.response.funcionalidades[]). */
export interface FeatureFlag {
  clave: string;
  habilitado: boolean;
  descripcion: string | null;
  actualizadoPor: string | null;
  updatedAt: string | null;
}
