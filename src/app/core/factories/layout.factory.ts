import { EnvironmentProviders, makeEnvironmentProviders, provideEnvironmentInitializer } from '@angular/core';
import { setupLayoutService } from '../services/layout.service';

/**
 * Proveedor para inicializar el layout service
 * @returns Proveedores de entorno para layout service
 */
export function provideLayout(): EnvironmentProviders {
    return makeEnvironmentProviders([
        provideEnvironmentInitializer(() => {
            setupLayoutService();
        })
    ]);
}