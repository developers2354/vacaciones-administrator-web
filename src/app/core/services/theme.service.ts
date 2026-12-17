import { Injectable, signal } from '@angular/core';

export type Tema = 'light' | 'dark';

const STORAGE_KEY = 'vac-theme';
/** Mismo selector que PrimeNG (app.config.ts: darkModeSelector) y app-tokens.scss. */
const CLASE_OSCURO = 'cl-inverted';

/** Tema claro/oscuro. El valor inicial lo aplica public/theme-init.js antes de arrancar Angular. */
@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly _tema = signal<Tema>(
    document.documentElement.classList.contains(CLASE_OSCURO) ? 'dark' : 'light');
  readonly tema = this._tema.asReadonly();

  toggle(): void {
    const siguiente: Tema = this._tema() === 'dark' ? 'light' : 'dark';
    document.documentElement.classList.toggle(CLASE_OSCURO, siguiente === 'dark');
    localStorage.setItem(STORAGE_KEY, siguiente);
    this._tema.set(siguiente);
  }
}
