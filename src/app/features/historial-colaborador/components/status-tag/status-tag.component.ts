import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';
import { PrimaStatus } from '../../models/historial-record.model';

@Component({
  selector: 'app-status-tag',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './status-tag.component.html',
  styleUrl: './status-tag.component.scss'
})
export class StatusTagComponent {
  @Input() status: PrimaStatus = 'pendiente';
  @Input() label?: string;

  get displayLabel(): string {
    if (this.label) return this.label;
    const labels: Record<PrimaStatus, string> = {
      pendiente: 'Pendiente',
      proceso: 'En proceso',
      pagado: 'Pagado',
      'anio-cero': 'Año 0'
    };
    return labels[this.status];
  }
}
