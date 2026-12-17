const UTF8_BOM = new Uint8Array([0xef, 0xbb, 0xbf]);

const MIME_TYPES = {
  csv: 'text/csv;charset=utf-8;',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
} as const;

/**
 * Guarda en el equipo un archivo de reporte generado por el backend (CSV o Excel).
 * Al CSV le agrega el BOM UTF-8 si no lo trae, para que Excel muestre acentos y ñ.
 */
export async function downloadReportFile(fileName: string, blob: Blob, format: keyof typeof MIME_TYPES): Promise<void> {
  let file: Blob;
  if (format === 'csv') {
    const head = new Uint8Array(await blob.slice(0, 3).arrayBuffer());
    const hasBom = head.length === 3 && head.every((b, i) => b === UTF8_BOM[i]);
    file = new Blob(hasBom ? [blob] : [UTF8_BOM, blob], { type: MIME_TYPES.csv });
  } else {
    file = new Blob([blob], { type: MIME_TYPES.xlsx });
  }

  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
