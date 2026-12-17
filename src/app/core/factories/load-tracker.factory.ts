import { EnvironmentProviders, makeEnvironmentProviders, provideEnvironmentInitializer } from "@angular/core";
import { trackRequestedResources, trackLoadedResources } from "../services/load-tracker.service";
import { stopLoading } from "../signals";

/**
* Inicializa la lectura del progreso de carga de la página
* @returns { EnvironmentProviders }
*/
export function provideLoadTracker(): EnvironmentProviders {
    return makeEnvironmentProviders([
        provideEnvironmentInitializer(() => {
            trackRequestedResources();
            trackLoadedResources();

            // La barra refleja únicamente la carga inicial de la página.
            // Una vez que la ventana termina de cargar la cerramos, en lugar de
            // perseguir el 100% de un total de recursos que crece con cada
            // llamada a la API (que además puede reportar duration=0 en
            // peticiones cross-origin y dejar la barra atascada).
            if (document.readyState === 'complete') {
                stopLoading();
            } else {
                window.addEventListener('load', () => stopLoading(), { once: true });
            }
        }),
    ]);
}
