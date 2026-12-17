import { startLoading, setProgress } from '../signals';

/**
 * Estado global para tracking de recursos de la aplicación
 * Mantiene el registro de recursos solicitados, cargados y observados
 */
const requestedResources: Set<string> = new Set();
const loadedResources: Set<string> = new Set();
const totalObservedResources: Set<string> = new Set();
let isInitialized = false;

/**
 * Rastrea los recursos lazy loading que han sido solicitados
 * Utiliza la Performance Observer API para monitorear las solicitudes de recursos
 * y actualiza el estado global de recursos solicitados
 */
export function trackRequestedResources(): void {
  const observer = new PerformanceObserver((list) => {
    const entries = list.getEntries() as PerformanceResourceTiming[];
    entries.forEach(entry => {
      if (!requestedResources.has(entry.name)) {
        requestedResources.add(entry.name);
        totalObservedResources.add(entry.name);
      }
    });
  });
  observer.observe({ entryTypes: ['resource'] });
}

/**
 * Rastrea los recursos lazy loading que han sido completamente cargados
 * Utiliza la Performance Observer API para monitorear la finalización de cargas
 * y actualiza el progreso global usando signals
 * Inicializa automáticamente el estado de carga en la primera ejecución
 */
export function trackLoadedResources(): void {
  if (!isInitialized) {
    startLoading();
    isInitialized = true;
  }

  const observer = new PerformanceObserver((list) => {
    const entries = list.getEntries() as PerformanceResourceTiming[];
    entries.forEach(entry => {
      if (!loadedResources.has(entry.name)) {
        const isValid = entry.duration > 0;
        if (!isValid) {
          return;
        }

        loadedResources.add(entry.name);
        totalObservedResources.add(entry.name);

        const total = totalObservedResources.size;
        const loaded = loadedResources.size;
        const progress = total === 0 ? 0 : (loaded / total) * 100;
        
        // Actualizar el progreso usando el signal
        setProgress(progress);
      }
    });
  });
  observer.observe({ entryTypes: ['resource'] });
}