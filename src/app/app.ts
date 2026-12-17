import { Component, inject } from '@angular/core';
import { LayoutContainer } from './layouts/layout-container';
import { isAppConfigLoaded } from './core/signals';
import { progress, isInProgress } from './core/signals/load-tracker';
import { ToastComponent } from './layouts/components/general/toast.component';
import { VacacionesService } from './core/services/vacaciones.service';

@Component({
  selector: 'app-root',
  imports: [LayoutContainer, ToastComponent],
  template: `
    @if (isInProgress()) {
      <progress id="progress-tracker" max="100" [value]="progress()"></progress>
    }
    @if (isConfigLoaded()) {
      <app-layout-container />
    }
    <app-toast />
  `
})
export class App {
  private vacacionesService = inject(VacacionesService);

  public progress = progress;
  public isInProgress = isInProgress;
  public isConfigLoaded = isAppConfigLoaded;

  constructor() {
    // Inicializar el flujo de datos global de la aplicación
    this.vacacionesService.inicializarDatosEmpleado();
  }

}