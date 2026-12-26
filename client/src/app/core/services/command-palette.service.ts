import { Injectable, signal } from '@angular/core';

/**
 * Coordinates the global Fast UI command palette overlay across layouts.
 */
@Injectable({
  providedIn: 'root',
})
export class CommandPaletteService {
  readonly isOpen = signal(false);

  open(): void {
    this.isOpen.set(true);
  }

  close(): void {
    this.isOpen.set(false);
  }

  toggle(): void {
    this.isOpen.update(open => !open);
  }
}
