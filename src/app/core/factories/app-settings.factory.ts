import { EnvironmentProviders, makeEnvironmentProviders, provideEnvironmentInitializer, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { initialize } from '../services/app-settings.service';

/**
 * Proveedor para inicializar configuración de aplicación
 * @returns Proveedores de entorno para configuración
 */
export function provideAppSettings(): EnvironmentProviders {
    return makeEnvironmentProviders([
        provideEnvironmentInitializer(() => {
            const http = inject(HttpClient);
            return initialize(http);
        })
    ]);
}
