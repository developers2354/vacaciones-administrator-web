/**
 * Observa el ancho de un elemento, en em (relativo a su propio font-size), para
 * que los componentes se adapten al espacio real disponible: cambia con la
 * escala de pantalla de Windows/macOS, el zoom y el tamaño de letra del usuario.
 * Devuelve la función para dejar de observar.
 */
export function observeWidthEm(el: HTMLElement, callback: (widthEm: number) => void): () => void {
  const medir = (widthPx: number) => {
    const fontSize = parseFloat(getComputedStyle(el).fontSize) || 16;
    callback(widthPx / fontSize);
  };

  if (typeof ResizeObserver === 'undefined') {
    medir(el.getBoundingClientRect().width);
    return () => undefined;
  }

  const observer = new ResizeObserver(entries => {
    const entry = entries.at(-1);
    if (entry) medir(entry.contentRect.width);
  });
  observer.observe(el);
  return () => observer.disconnect();
}

/** Meses a mostrar en un calendario inline según el ancho disponible (≈22em por mes). */
export function mesesQueCaben(widthEm: number, max = 2): number {
  return Math.max(1, Math.min(max, Math.floor(widthEm / 22)));
}
