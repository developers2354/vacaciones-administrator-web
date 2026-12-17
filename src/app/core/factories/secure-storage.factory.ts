import { EnvironmentProviders, makeEnvironmentProviders } from "@angular/core";
import { secureStorageService } from "../services/secure-storage.service";

/**
 * Proveedor para servicio de almacenamiento seguro
 * @returns Proveedores de entorno para almacenamiento seguro
 */
export function provideSecureStorage(): EnvironmentProviders {
    return makeEnvironmentProviders([
        { provide: 'SECURE_STORAGE_SERVICE', useValue: secureStorageService }
    ]);
}