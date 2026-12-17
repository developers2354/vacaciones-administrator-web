import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { RouterModule } from '@angular/router';

@Component({
  selector: 'app-home-page',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule
  ],
  templateUrl: './home-page.component.html',
  styleUrl: './home-page.component.scss'
})
export class HomePageComponent implements OnInit {
  // El servicio VacacionesService (en app.ts) se encarga de la carga global del empleado

  ngOnInit(): void {
    // La carga se maneja de forma centralizada y reactiva
  }
}
