import { Injectable, inject } from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { environment } from '../../../environments/environment';
import { WebVitalsMetric, CustomMetric } from '../models/performance.model';

/**
 * Servicio de monitoreo de performance y Core Web Vitals
 */
@Injectable()
export class PerformanceMonitorService {
  private readonly document = inject(DOCUMENT);
  private metrics: Map<string, WebVitalsMetric> = new Map();
  private customMetrics: CustomMetric[] = [];
  private isInitialized = false;

  /**
   * Inicializa monitoreo de performance
   */
  initialize(): void {
    if (this.isInitialized || !environment.production) {
      return;
    }

    // Inicializar Performance API nativa
    this.initializeNativePerformanceMonitoring();
    this.initializePerformanceObserver();
  }

  /**
   * Inicializa Performance Observer para métricas modernas
   */
  private initializePerformanceObserver(): void {
    if (!('PerformanceObserver' in window)) return;

    try {
      // Observer para LCP
      const lcpObserver = new PerformanceObserver((entryList) => {
        const entries = entryList.getEntries();
        const lastEntry = entries[entries.length - 1];
        this.recordWebVitalMetric('LCP', lastEntry.startTime);
      });
      lcpObserver.observe({ entryTypes: ['largest-contentful-paint'] });

      // Observer para FID
      const fidObserver = new PerformanceObserver((entryList) => {
        const entries = entryList.getEntries();
        entries.forEach(entry => {
          const eventEntry = entry as any; // Cast para compatibilidad TS
          if (eventEntry.processingStart && eventEntry.startTime) {
            const fid = eventEntry.processingStart - eventEntry.startTime;
            this.recordWebVitalMetric('FID', fid);
          }
        });
      });
      fidObserver.observe({ entryTypes: ['first-input'] });

      // Observer para CLS
      let clsValue = 0;
      const clsObserver = new PerformanceObserver((entryList) => {
        const entries = entryList.getEntries();
        entries.forEach(entry => {
          if (!(entry as any).hadRecentInput) {
            clsValue += (entry as any).value;
          }
        });
        this.recordWebVitalMetric('CLS', clsValue);
      });
      clsObserver.observe({ entryTypes: ['layout-shift'] });

    } catch (error) {
      console.warn('[Performance Monitor] PerformanceObserver not fully supported:', error);
    }
  }

  /**
   * Registra métrica de Web Vital
   */
  private recordWebVitalMetric(name: 'CLS' | 'FID' | 'FCP' | 'LCP' | 'TTFB', value: number): void {
    const rating = this.getRating(name, value);
    const metric: WebVitalsMetric = {
      name,
      value,
      rating,
      delta: value,
      id: `${name}-${Date.now()}`,
      navigationType: 'navigate'
    };

    this.metrics.set(name, metric);
    //console.log(`[Performance Monitor] ${name}:`, { value, rating });
    this.sendMetricToAnalytics(metric);
  }

  /**
   * Determina rating según umbrales de Core Web Vitals
   */
  private getRating(name: string, value: number): 'good' | 'needs-improvement' | 'poor' {
    const thresholds = {
      'LCP': { good: 2500, poor: 4000 },
      'FID': { good: 100, poor: 300 },
      'CLS': { good: 0.1, poor: 0.25 },
      'FCP': { good: 1800, poor: 3000 },
      'TTFB': { good: 800, poor: 1800 }
    };

    const threshold = thresholds[name as keyof typeof thresholds];
    if (!threshold) return 'good';

    if (value <= threshold.good) return 'good';
    if (value <= threshold.poor) return 'needs-improvement';
    return 'poor';
  }

  /**
   * Inicializa monitoreo con Performance API nativa
   */
  private initializeNativePerformanceMonitoring(): void {
    if (!('performance' in window)) return;

    // Monitorear Navigation Timing
    window.addEventListener('load', () => {
      setTimeout(() => {
        const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
        
        if (navigation) {
          this.recordCustomMetric('page-load-time', navigation.loadEventEnd - navigation.fetchStart);
          this.recordCustomMetric('dom-content-loaded', navigation.domContentLoadedEventEnd - navigation.fetchStart);
          this.recordCustomMetric('first-byte', navigation.responseStart - navigation.fetchStart);
        }
      }, 0);
    });

    this.isInitialized = true;
  }

  /**
   * Registra métrica personalizada
   */
  recordCustomMetric(name: string, value: number, context?: Record<string, any>): void {
    const metric: CustomMetric = {
      name,
      value,
      timestamp: Date.now(),
      context
    };

    this.customMetrics.push(metric);
    //console.log(`[Performance Monitor] Custom metric - ${name}:`, value);

    // Limitar métricas almacenadas
    if (this.customMetrics.length > 100) {
      this.customMetrics = this.customMetrics.slice(-50);
    }
  }

  /**
   * Mide tiempo de ejecución de función
   */
  async measureFunction<T>(name: string, fn: () => Promise<T> | T): Promise<T> {
    const startTime = performance.now();
    
    try {
      const result = await fn();
      const duration = performance.now() - startTime;
      this.recordCustomMetric(`function-${name}`, duration);
      return result;
    } catch (error) {
      const duration = performance.now() - startTime;
      this.recordCustomMetric(`function-${name}-error`, duration);
      throw error;
    }
  }

  /**
   * Mide tiempo de carga de recursos
   */
  measureResourceTiming(resourceName: string): void {
    if (!('performance' in window)) return;

    const resources = performance.getEntriesByType('resource') as PerformanceResourceTiming[];
    const resource = resources.find(r => r.name.includes(resourceName));

    if (resource) {
      this.recordCustomMetric(`resource-${resourceName}`, resource.duration);
    }
  }

  /**
   * Obtiene métricas recolectadas
   */
  getMetrics(): {
    webVitals: WebVitalsMetric[];
    custom: CustomMetric[];
  } {
    return {
      webVitals: Array.from(this.metrics.values()),
      custom: [...this.customMetrics]
    };
  }

  /**
   * Envía métrica a sistema de analytics
   */
  private sendMetricToAnalytics(metric: WebVitalsMetric): void {
    // Envío a analytics en producción
    if (environment.production) {
      // Ejemplo: gtag('event', metric.name, { value: metric.value });
      //console.log('[Performance Monitor] Would send to analytics:', metric);
    }
  }

  /**
   * Genera reporte de performance
   */
  generatePerformanceReport(): string {
    const { webVitals, custom } = this.getMetrics();
    
    let report = '=== Performance Report ===\n\n';
    
    // Core Web Vitals
    if (webVitals.length > 0) {
      report += 'Core Web Vitals:\n';
      webVitals.forEach(metric => {
        report += `  ${metric.name}: ${metric.value.toFixed(2)}ms (${metric.rating})\n`;
      });
      report += '\n';
    }
    
    // Métricas personalizadas
    if (custom.length > 0) {
      report += 'Custom Metrics:\n';
      custom.slice(-10).forEach(metric => {
        report += `  ${metric.name}: ${metric.value.toFixed(2)}ms\n`;
      });
    }
    
    return report;
  }

  /**
   * Limpia métricas almacenadas
   */
  clearMetrics(): void {
    this.metrics.clear();
    this.customMetrics = [];
    //console.log('[Performance Monitor] Metrics cleared');
  }
}