import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { HistorialRecord } from '../../models/historial-record.model';

@Component({
  selector: 'app-employee-history-card',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './employee-history-card.component.html',
  styleUrl: './employee-history-card.component.scss'
})
export class EmployeeHistoryCardComponent {
  @Input() record: HistorialRecord | null = null;
  @Output() verMas = new EventEmitter<HistorialRecord>();
  @Output() detallePrima = new EventEmitter<HistorialRecord>();

  onVerMas(): void {
    if (this.record) this.verMas.emit(this.record);
  }

  onDetallePrima(): void {
    if (this.record) this.detallePrima.emit(this.record);
  }
}
