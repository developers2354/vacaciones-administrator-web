/**
 * Guarda un Blob en el equipo del usuario con el nombre indicado
 * (descarga directa, sin abrir una página nueva).
 */
export function saveBlobAs(blob: Blob, fileName: string, mimeType?: string): void {
  const file = mimeType ? new Blob([blob], { type: mimeType }) : blob;
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
