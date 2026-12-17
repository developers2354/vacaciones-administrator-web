/**
 * Constantes relacionadas con performance y métricas
 */
export const PERFORMANCE_CONSTANTS = {
  // Web Vitals Thresholds
  WEB_VITALS: {
    LCP: { good: 2_500, poor: 4_000 },
    FID: { good: 100, poor: 300 },
    CLS: { good: 0.1, poor: 0.25 },
    FCP: { good: 1_800, poor: 3_000 },
    TTFB: { good: 800, poor: 1_800 }
  },
  
  // Cache limits
  CACHE: {
    MAX_ENTRIES: 100,
    MAX_CUSTOM_METRICS: 100,
    METRICS_SLICE_SIZE: 50
  },
  
  // Progress tracking
  PROGRESS: {
    MIN_VALUE: 0,
    MAX_VALUE: 100,
    COMPLETE_THRESHOLD: 100
  },
  
  // Monitoring
  MONITORING: {
    RECENT_METRICS_COUNT: 10,
    REPORT_PRECISION: 2
  }
} as const;