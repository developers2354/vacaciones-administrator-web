/**
 * Métricas de Core Web Vitals
 */
export interface WebVitalsMetric {
  name: 'CLS' | 'FID' | 'FCP' | 'LCP' | 'TTFB';
  value: number;
  rating: 'good' | 'needs-improvement' | 'poor';
  delta: number;
  id: string;
  navigationType: string;
}

/**
 * Métricas de performance personalizadas
 */
export interface CustomMetric {
  name: string;
  value: number;
  timestamp: number;
  context?: Record<string, any>;
}