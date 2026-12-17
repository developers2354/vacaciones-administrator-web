export type PageItem = number | 'ellipsis';

export function totalPaginas(totalRegistros: number, pageSize: number): number {
  return Math.max(1, Math.ceil(totalRegistros / pageSize));
}

/** Números de página a mostrar: primera, última y una ventana de ±2 alrededor de la actual. */
export function numerosDePagina(actual: number, total: number): PageItem[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const result: PageItem[] = [1];
  const windowStart = Math.max(2, actual - 2);
  const windowEnd = Math.min(total - 1, actual + 2);
  if (windowStart > 2) result.push('ellipsis');
  for (let i = windowStart; i <= windowEnd; i++) result.push(i);
  if (windowEnd < total - 1) result.push('ellipsis');
  result.push(total);
  return result;
}
