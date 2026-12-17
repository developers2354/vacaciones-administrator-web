import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { appSettings } from '../../core/signals';

/**
 * Componente para el layout simple
 * Utilizado para páginas que no requieren menú, como login o páginas de error
 */
@Component({
  selector: 'app-custom-layout',
  standalone: true,
  imports: [RouterOutlet],
  template: `
    <main id="main" class="simple-layout">
      <div class="content">
        <router-outlet></router-outlet>
      </div>
    </main>
  `,
  styles: [`
    .simple-layout {
      width: 100vw;
      height: 100vh;
      margin: 0;
      padding: 0;
      overflow: hidden;
    }
    .content {
      width: 100%;
      height: 100%;
    }
  `]
})
export class CustomLayout {
}
