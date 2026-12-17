import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

import { NavbarComponent } from '../components/navbar/navbar.component';
import { SidebarComponent } from '../components/sidebar/sidebar.component';
import { FooterComponent } from "../components/footer/footer.component";

/**
 * Componente para el layout completo
 * Incluye header, sidebar, contenido principal y footer
 */
@Component({
  selector: 'app-full-layout',
  standalone: true,
  imports: [
    RouterOutlet,
    NavbarComponent,
    SidebarComponent,
    FooterComponent
  ],
  template: `
    <app-sidebar/>
    <app-navbar/>
    <main id="main">
      <div class="content">
        <router-outlet></router-outlet>
      </div>
      <app-footer/>
    </main>
  `
})
export class FullLayout {}
