import { EnvironmentProviders, makeEnvironmentProviders, provideEnvironmentInitializer, ErrorHandler } from '@angular/core';
import { PerformanceMonitorService } from '../services/performance-monitor.service';
import { ErrorHandlerService } from '../services/error-handler.service';

/**
 * Factory para configurar servicios de monitoreo y manejo de errores
 * @returns EnvironmentProviders con configuración de monitoreo
 */
export function provideMonitoring(): EnvironmentProviders {
  return makeEnvironmentProviders([
    PerformanceMonitorService,
    { provide: ErrorHandler, useClass: ErrorHandlerService },
    { provide: ErrorHandlerService, useExisting: ErrorHandler },
    provideEnvironmentInitializer(() => {
      // Inicializar monitoreo de performance
      const performanceMonitor = new PerformanceMonitorService();
      performanceMonitor.initialize();
      
      // Registrar métricas iniciales
      performanceMonitor.recordCustomMetric('app-initialization', performance.now());
      
      console.log('[Monitoring Factory] Performance monitoring initialized');
    })
  ]);
}