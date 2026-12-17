import { inject, Injectable } from '@angular/core';
import { NavigationExtras, Router } from '@angular/router';
import { layoutActions, LayoutType } from './layout.service';

export interface RedirectOptions {
  route: string;
  layout?: LayoutType;
  queryParams?: Record<string, any>;
  navigationExtras?: NavigationExtras;
  delay?: number;
}

@Injectable({
  providedIn: 'root'
})
export class RedirectService {
  private readonly router = inject(Router);

  /**
   * Redirige a una ruta con opciones avanzadas
   */
  redirectTo(options: RedirectOptions): Promise<boolean> {
    // Cambiar layout si se especifica
    if (options.layout) {
      layoutActions.setLayout(options.layout);
    }

    // Preparar parámetros de navegación
    const navigationExtras: NavigationExtras = {
      queryParams: options.queryParams,
      ...options.navigationExtras
    };

    // Redirigir con o sin delay
    if (options.delay && options.delay > 0) {
      return new Promise(resolve => {
        setTimeout(() => {
          resolve(this.router.navigate([options.route], navigationExtras));
        }, options.delay);
      });
    }

    return this.router.navigate([options.route], navigationExtras);
  }

  /**
   * Redirección rápida basada en respuesta de API
   */
  redirectBasedOnApiResponse(apiResponse: any): void {
    const redirectConfig = this.getRedirectConfig(apiResponse);
    if (redirectConfig) {
      this.redirectTo(redirectConfig);
    }
  }

  /**
   * Configuración de redirección basada en respuesta
   */
  private getRedirectConfig(apiResponse: any): RedirectOptions | null {
    // Lógica personalizada basada en tu API
    if (apiResponse.success) {
      return {
        route: '/home',
        layout: 'full',
        queryParams: { success: true }
      };
    } else if (apiResponse.error) {
      return {
        route: '/landing',
        layout: 'simple',
        queryParams: { error: apiResponse.error }
      };
    }

    return null;
  }

  /**
   * Redirección externa
   */
  redirectExternal(url: string, newWindow: boolean = false): void {
    if (newWindow) {
      window.open(url, '_blank', 'noopener,noreferrer');
    } else {
      window.location.href = url;
    }
  }
}