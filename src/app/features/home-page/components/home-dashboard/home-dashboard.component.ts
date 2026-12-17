import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject } from '@angular/core';
import { Router } from '@angular/router';
import { empleadoDataSignal } from '../../../../core/signals/empleado-data.signal';
import { msalProfileSignal } from '../../../../core/signals/user-profile/user-profile.signal';

@Component({
  selector: 'app-home-dashboard',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './home-dashboard.component.html',
  styleUrl: './home-dashboard.component.scss'
})
export class HomeDashboardComponent implements OnInit {
  private router = inject(Router);

  public userProfile = empleadoDataSignal;

  /**
   * Numero de empleado que se muestra como numero de colaborador. Se toma el de
   * la sesion (el del token de MSAL) y no el personNumber del detalle, porque
   * es el que el negocio considera oficial. Si una sesion anterior quedo en
   * cache sin ese dato se usa personNumber como respaldo.
   */
  public numEmpleadoSesion = computed(() =>
    this.userProfile()?.numEmpleadoSesion ?? this.userProfile()?.personNumber ?? null
  );

  public fechaPrimaVacacional = computed(() => this.userProfile()?.fechaPrimaVacacional ?? null);

  /**
   * Estatus de la prima vacacional (sólo informativo, la fecha no se puede modificar):
   * pendiente antes de la quincena de pago, en proceso durante la quincena,
   * pagado después, y Año 0 cuando aún no tiene fecha.
   */
  public primaStatus = computed<'pendiente' | 'proceso' | 'pagado' | 'anio-cero' | null>(() => {
    const fecha = this.fechaPrimaVacacional();
    if (!fecha) return 'anio-cero';

    // Formato esperado: DD-MM-YYYY
    const parts = fecha.split('-');
    if (parts.length !== 3) return null;
    const day = parseInt(parts[0], 10);
    const month = parseInt(parts[1], 10) - 1;
    const year = parseInt(parts[2], 10);
    if (isNaN(day) || isNaN(month) || isNaN(year)) return null;

    // Quincena: 1-15 o 16-último día del mes
    const quinStart = day <= 15 ? new Date(year, month, 1) : new Date(year, month, 16);
    const quinEnd = day <= 15 ? new Date(year, month, 15) : new Date(year, month + 1, 0);

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (today > quinEnd) return 'pagado';
    if (today >= quinStart) return 'proceso';
    return 'pendiente';
  });

  /**
   * Antigüedad en años con un decimal (ej. 5.4). El backend envía `seniority` como
   * fecha de antigüedad (YYYY-MM-DD); si ya viene numérica se muestra tal cual.
   */
  public antiguedad = computed(() => {
    const raw = this.userProfile()?.seniority;
    if (raw === null || raw === undefined || raw === '') return '';
    const text = String(raw).trim();
    if (/^\d+(\.\d+)?$/.test(text)) return text;

    const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(text);
    if (!match) return text;
    const inicio = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
    const hoy = new Date();
    const anios = (hoy.getTime() - inicio.getTime()) / (365.25 * 24 * 60 * 60 * 1000);
    return anios < 0 ? '0.0' : anios.toFixed(1);
  });

  public userPhoto = computed(() => {
    const data = this.userProfile();
    if (data?.photo && data.photo.trim().length > 0) {
      return data.photo.startsWith('data:')
        ? data.photo
        : `data:image/png;base64,${data.photo}`;
    }
    return null;
  });

  public userInitials = computed(() => {
    const data = this.userProfile();
    const profile = msalProfileSignal();

    if (profile?.displayName) {
      const names = profile.displayName.split(' ');
      return names.length > 1
        ? `${names[0][0]}${names[1][0]}`.toUpperCase()
        : names[0][0].toUpperCase();
    }

    if (data?.name) {
      const names = data.name.split(' ');
      return names.length >= 2
        ? `${names[0][0]}${names[1][0]}`.toUpperCase()
        : names[0][0].toUpperCase();
    }

    return '---';
  });

  ngOnInit(): void {
    // Los datos ya vienen consolidados en el perfil del usuario
  }

  /**
   * Redirige al colaborador a la pantalla para agendar sus vacaciones.
   */
  public irAAgendarVacaciones(): void {
    this.router.navigate(['/home/agendar']);
  }
}
