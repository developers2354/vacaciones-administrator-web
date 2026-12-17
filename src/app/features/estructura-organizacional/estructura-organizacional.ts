import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AutoCompleteModule } from 'primeng/autocomplete';
import { VacacionesService } from '../../core/services/vacaciones.service';
import { VacacionesAdminService } from '../../core/services/vacacionesadmin.service';
import { TeamKpis } from '../../core/models/team-kpis.model';
import { empleadoDataSignal } from '../../core/signals/empleado-data.signal';
import { equipoGerente } from '../../core/signals/menu-role.signal';
import { ToastService } from '../../layouts/components/general/toast.service';
import { getUserMessage } from '../../core/utils/user-error-message.util';

export interface OrgNode {
  personId: string;
  assignmentId: string;
  displayName: string;
  assignmentName: string;
  department?: string;
  employeeNumber: string;
  hasChildren: boolean;
  initials: string;
  depth: number;
  expanded: boolean;
  childrenIds: string[];
}

@Component({
  selector: 'app-estructura-organizacional',
  standalone: true,
  imports: [CommonModule, FormsModule, AutoCompleteModule],
  templateUrl: './estructura-organizacional.html',
  styleUrl: './estructura-organizacional.scss'
})
export class EstructuraOrganizacionalPage implements OnInit {
  private vacacionesService = inject(VacacionesService);
  private vacacionesAdminService = inject(VacacionesAdminService);
  private toastService = inject(ToastService);

  /** Resultados del autocomplete de búsqueda. */
  busquedaResultados: { numero: string; nombre: string; puesto: string; personId: string; assignmentId: string }[] = [];
  /** Persona seleccionada en el autocomplete (chip activo). */
  personaBuscada: { numero: string; nombre: string; personId: string; assignmentId: string } | null = null;
  /** Término escrito en el autocomplete. */
  busquedaTerm: any = null;
  busquedaCargando = false;

  isInitialLoading = signal(false);
  loadingIds = signal<Set<string>>(new Set());

  /** KPIs de toda la estructura (foto horaria del backend); null mientras carga o si no hay foto. */
  kpis = signal<TeamKpis | null>(null);
  /** Hora de la foto ("HH:mm") para el texto "Actualizado". */
  kpisHora = computed(() => {
    const asOf = this.kpis()?.asOf ?? '';
    return asOf.length >= 16 ? asOf.substring(11, 16) : '';
  });

  private nodeMap = new Map<string, OrgNode>();
  visibleIds = signal<string[]>([]);

  get visibleNodes(): OrgNode[] {
    return this.visibleIds().map(id => this.nodeMap.get(id)!).filter(Boolean);
  }

  /** Busca colaboradores en todo el subárbol del gerente usando el API (como Suplencias). */
  buscarColaboradores(event: { query: string }): void {
    const term = event.query.trim();
    if (term.length < 3) { this.busquedaResultados = []; return; }

    const esSoloDigitos = /^\d+$/.test(term);
    const { personId, assignmentId } = equipoGerente();

    if (!personId) return;

    this.busquedaCargando = true;
    const params: any = { personId, assignmentId, limit: 20, offset: 0 };
    if (esSoloDigitos) {
      params.personNumber = term;
    } else {
      params.displayName = term;
    }

    this.vacacionesAdminService.searchWorkers(params).subscribe({
      next: (res) => {
        const empleados: any[] = res?.data?.response?.empleados ?? res?.data?.response ?? [];
        this.busquedaResultados = empleados.map((e: any) => ({
          numero: e.num_empleado ?? e.personNumber ?? '',
          nombre: e.nom_empleado ?? e.displayName ?? '',
          puesto: e.puesto ?? e.jobTitle ?? '',
          personId: String(e.PersonId ?? e.personId ?? ''),
          assignmentId: String(e.assignmentId ?? '')
        }));
        this.busquedaCargando = false;
      },
      error: () => {
        this.busquedaResultados = [];
        this.busquedaCargando = false;
      }
    });
  }

  /** Al elegir una persona: la muestra como raíz y carga su equipo para saber si es manager o colaborador. */
  seleccionarPersona(item: any): void {
    if (!item?.personId) return;
    this.personaBuscada = item;
    this.busquedaTerm = null;

    const node: OrgNode = {
      personId: item.personId,
      assignmentId: item.assignmentId,
      displayName: item.nombre,
      assignmentName: item.puesto,
      employeeNumber: item.numero,
      hasChildren: false,
      initials: this._getInitials(item.nombre),
      depth: 0,
      expanded: false,
      childrenIds: []
    };
    this.nodeMap.set(item.personId, node);
    this.visibleIds.set([item.personId]);

    if (!node.assignmentId) {
      this.toastService.show('No se pudo cargar el equipo de este colaborador', 'error');
      return;
    }
    this._expandNode(node);
  }

  /** Vuelve al árbol del gerente de sesión. */
  limpiarBusqueda(): void {
    this.personaBuscada = null;
    this.busquedaTerm = null;
    this.busquedaResultados = [];
    this._buildManagerNode();
  }

  ngOnInit(): void {
    this._buildManagerNode();
    this._cargarKpis();
  }

  private _cargarKpis(): void {
    const managerId = empleadoDataSignal()?.personId;
    if (!managerId) return;
    // Sin foto o con error se quedan los guiones: los indicadores no bloquean la pantalla.
    this.vacacionesAdminService.getTeamKpis(String(managerId)).subscribe({
      next: (kpis) => this.kpis.set(kpis),
      error: () => this.kpis.set(null)
    });
  }

  generarReporte(): void {
    const nodes = Array.from(this.nodeMap.values()).filter(n => n.depth > 0);
    if (nodes.length === 0) {
      this.toastService.show('Expande el árbol para cargar colaboradores antes de descargar', 'warning');
      return;
    }

    const headers = ['Numero Empleado', 'Nombre', 'Puesto'];
    const rows = nodes.map(n => [
      `"${n.employeeNumber}"`,
      `"${n.displayName}"`,
      `"${n.assignmentName}"`
    ]);

    const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.setAttribute('href', URL.createObjectURL(blob));
    link.setAttribute('download', 'Reporte_Estructura_Organizacional.csv');
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  private _buildManagerNode(): void {
    const profile = empleadoDataSignal();
    if (!profile?.personId) return;

    const managerId = String(profile.personId);
    const node: OrgNode = {
      personId: managerId,
      assignmentId: String(profile.assignmentId ?? ''),
      displayName: profile.displayName ?? profile.name ?? '',
      assignmentName: profile.positionName ?? profile.jobTitle ?? '',
      department: profile.department ?? '',
      employeeNumber: profile.personNumber ?? '',
      hasChildren: true,
      initials: this._getInitials(profile.displayName ?? profile.name ?? ''),
      depth: 0,
      expanded: false,
      childrenIds: []
    };

    this.nodeMap.set(managerId, node);
    this.visibleIds.set([managerId]);
  }

  toggleNode(node: OrgNode): void {
    if (node.expanded) {
      this._collapseNode(node);
    } else {
      this._expandNode(node);
    }
  }

  private _expandNode(node: OrgNode): void {
    // Children already loaded → just show them
    if (node.childrenIds.length > 0) {
      node.expanded = true;
      const ids = this.visibleIds();
      const idx = ids.indexOf(node.personId);
      this.visibleIds.set([...ids.slice(0, idx + 1), ...node.childrenIds, ...ids.slice(idx + 1)]);
      return;
    }

    // Load from API
    const loading = new Set(this.loadingIds());
    loading.add(node.personId);
    this.loadingIds.set(loading);

    this.vacacionesService.getDirectReports(node.personId, node.assignmentId).subscribe({
      next: (res) => {
        const list: any[] = res?.data?.response ?? [];
        const childIds: string[] = [];

        for (const item of list) {
          const childId = String(item.personId);
          const child: OrgNode = {
            personId: childId,
            assignmentId: String(item.assignmentId),
            displayName: item.displayName ?? '',
            assignmentName: item.assignmentName ?? '',
            employeeNumber: (item.assignmentNumber ?? '').slice(1),
            hasChildren: (item.directReportsCount ?? 0) > 0 || item.isManager === true,
            initials: this._getInitials(item.displayName ?? ''),
            depth: node.depth + 1,
            expanded: false,
            childrenIds: []
          };
          this.nodeMap.set(childId, child);
          childIds.push(childId);
        }

        node.childrenIds = childIds;
        node.hasChildren = childIds.length > 0;
        node.expanded = node.hasChildren;

        const done = new Set(this.loadingIds());
        done.delete(node.personId);
        this.loadingIds.set(done);

        const ids = this.visibleIds();
        const idx = ids.indexOf(node.personId);
        this.visibleIds.set([...ids.slice(0, idx + 1), ...childIds, ...ids.slice(idx + 1)]);
      },
      error: (err) => {
        const done = new Set(this.loadingIds());
        done.delete(node.personId);
        this.loadingIds.set(done);
        this.toastService.show(getUserMessage(err), 'error');
      }
    });
  }

  private _collapseNode(node: OrgNode): void {
    node.expanded = false;
    const toRemove = new Set<string>();
    this._collectDescendants(node, toRemove);
    for (const id of toRemove) {
      const n = this.nodeMap.get(id);
      if (n) n.expanded = false;
    }
    this.visibleIds.set(this.visibleIds().filter(id => !toRemove.has(id)));
  }

  private _collectDescendants(node: OrgNode, result: Set<string>): void {
    for (const childId of node.childrenIds) {
      result.add(childId);
      const child = this.nodeMap.get(childId);
      if (child) this._collectDescendants(child, result);
    }
  }

  private _getInitials(name: string): string {
    if (!name) return '';
    const parts = name.trim().split(/\s+/);
    const first = parts[0]?.charAt(0) ?? '';
    const last = parts.length >= 3 ? parts[2].charAt(0) : (parts[1]?.charAt(0) ?? '');
    return (first + last).toUpperCase();
  }
}
