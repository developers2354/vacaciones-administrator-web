import { provideHttpClient, withInterceptors, withInterceptorsFromDi } from '@angular/common/http';
import { ApplicationConfig, provideZoneChangeDetection } from '@angular/core';
import { provideAnimations } from '@angular/platform-browser/animations';
import { provideRouter, withHashLocation } from '@angular/router';

import { provideAppSettings, provideLoadTracker, provideMsal, provideSecureStorage } from './core/factories';
import { provideLayout } from './core/factories/layout.factory';
import { provideMonitoring } from './core/factories/monitoring.factory';

import { appPreset } from './core/theme/app-preset';
import { providePrimeNG } from 'primeng/config';

import { DialogService } from 'primeng/dynamicdialog';
import { routes } from './app.routes';
import { apiAuthInterceptor } from './core/interceptors/api-auth.interceptor';
import { httpErrorInterceptor } from './core/interceptors/http-error.interceptor';

const themePreset = {
  theme: {
    preset: appPreset,
    options: {
      darkModeSelector: '.cl-inverted'
    }
  },
  translation: {
    firstDayOfWeek: 1,
    dayNames: ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'],
    dayNamesShort: ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'],
    dayNamesMin: ['D', 'L', 'M', 'X', 'J', 'V', 'S'],
    monthNames: ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'],
    monthNamesShort: ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'],
    today: 'Hoy',
    clear: 'Limpiar'
  }
}

export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideMsal(),
    provideHttpClient(
      withInterceptors([httpErrorInterceptor, apiAuthInterceptor]),
      withInterceptorsFromDi()
    ),
    provideAppSettings(),
    provideLoadTracker(),
    provideSecureStorage(),
    provideLayout(),
    provideMonitoring(),
    provideAnimations(),
    providePrimeNG(themePreset),
    provideRouter(routes, withHashLocation()),
    DialogService
  ]
};

