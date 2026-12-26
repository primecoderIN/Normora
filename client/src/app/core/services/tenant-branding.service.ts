import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '@env/environment';
import { Subscription, catchError, of, tap } from 'rxjs';
import { TenantBranding, Theme, createTheme } from '@primecoderin/fast-ui-angular';
import { ApiResponse } from '../models/api-response.model';

export interface TenantBrandingDto {
  tenantId: string;
  tenantName: string;
  primaryColor: string | null;
  secondaryColor: string | null;
  logoUrl: string | null;
  logoUrlDark: string | null;
  faviconUrl: string | null;
}

const DEFAULT_PRIMARY_HEX = '#4f46e5';
const PRIMARY_SHADE_KEYS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950] as const;

/**
 * Service managing tenant white-label branding.
 * Dynamically computes palette CSS custom properties from the tenant's primary hex color,
 * resets cleanly when switching to unbranded workspaces, and exposes the active Fast UI theme signal.
 */
@Injectable({
  providedIn: 'root'
})
export class TenantBrandingService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/api/tenants`;
  private activeFetchSub?: Subscription;

  /** The active branding configuration exposed as a reactive signal. */
  readonly currentBranding = signal<TenantBrandingDto | null>(null);

  /** Reactive branding token payload consumed by Fast UI's design-system provider. */
  readonly fastBranding = signal<TenantBranding>({
    primary: DEFAULT_PRIMARY_HEX,
    onPrimary: '#ffffff',
  });

  /** Unified Fast UI theme combining dynamic tenant branding with calibrated SaaS density/type tokens. */
  readonly fastTheme = computed<Theme>(() =>
    createTheme({
      branding: this.fastBranding(),
      tokens: {
        'size-sidenav': '232px',
        'size-sidenav-collapsed': '60px',
        'text-title': '22px',
        'text-dialog-title': '18px',
        'text-figure': '20px',
        'text-h1': '26px',
        'text-h2': '20px',
        'text-h3': '17px',
        'text-section': '15px',
        'text-body': '13.5px',
        'text-body-sm': '12.5px',
        'text-caption': '11.5px',
      },
    })
  );

  /** Cancels any in-flight branding fetch and loads branding for the given workspace slug. */
  loadBrandingForSlug(slug: string): void {
    this.activeFetchSub?.unsubscribe();
    this.activeFetchSub = this.applyBrandingForSlug(slug).subscribe();
  }

  /** Fetches branding metadata for a tenant slug and applies CSS variables globally. */
  applyBrandingForSlug(slug: string) {
    return this.http.get<ApiResponse<TenantBrandingDto>>(`${this.apiUrl}/branding/${encodeURIComponent(slug)}`).pipe(
      tap(response => {
        if (response.success && response.data) {
          this.currentBranding.set(response.data);
          this.applyCssVariables(response.data);
        } else {
          this.resetToDefaultBranding();
        }
      }),
      catchError(() => {
        this.resetToDefaultBranding();
        return of(null);
      })
    );
  }

  /** Persists updated branding configurations (colors, logos, favicon). */
  updateBranding(payload: FormData) {
    return this.http.put<ApiResponse<TenantBrandingDto>>(`${this.apiUrl}/branding`, payload).pipe(
      tap(response => {
        if (response.success && response.data) {
          this.currentBranding.set(response.data);
          this.applyCssVariables(response.data);
        }
      })
    );
  }

  /** Fetches branding for the currently authenticated tenant by slug. */
  applyBrandingForAuthenticatedTenant(tenantSlug: string) {
    return this.applyBrandingForSlug(tenantSlug);
  }

  /** Resets theme variables and Fast UI branding tokens back to Normora defaults. */
  resetToDefaultBranding(): void {
    this.currentBranding.set(null);
    this.fastBranding.set({
      primary: DEFAULT_PRIMARY_HEX,
      onPrimary: '#ffffff',
    });
    this.clearCustomProperties();
  }

  private clearCustomProperties(): void {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;
    root.style.removeProperty('--brand-primary');
    root.style.removeProperty('--primary');
    root.style.removeProperty('--p-primary-color');
    root.style.removeProperty('--primary-hover');
    root.style.removeProperty('--brand-primary-hover');
    root.style.removeProperty('--brand-secondary');
    root.style.removeProperty('--secondary');
    for (const shade of PRIMARY_SHADE_KEYS) {
      root.style.removeProperty(`--primary-${shade}`);
      root.style.removeProperty(`--p-primary-${shade}`);
    }
  }

  private applyCssVariables(branding: TenantBrandingDto): void {
    if (typeof document === 'undefined') return;

    const root = document.documentElement;
    const validPrimary = branding.primaryColor ? this.normalizeHex(branding.primaryColor) : null;

    if (validPrimary) {
      this.fastBranding.set({
        primary: validPrimary,
        onPrimary: this.getContrastForeground(validPrimary),
      });

      root.style.setProperty('--brand-primary', validPrimary);
      root.style.setProperty('--primary', validPrimary);

      const palette = this.generatePalette(validPrimary);
      for (const [shade, value] of Object.entries(palette)) {
        root.style.setProperty(`--primary-${shade}`, value);
        root.style.setProperty(`--p-primary-${shade}`, value);
      }
      root.style.setProperty('--p-primary-color', validPrimary);

      if (palette[700]) {
        root.style.setProperty('--primary-hover', palette[700]);
        root.style.setProperty('--brand-primary-hover', palette[700]);
      }
    } else {
      this.fastBranding.set({
        primary: DEFAULT_PRIMARY_HEX,
        onPrimary: '#ffffff',
      });
      this.clearCustomProperties();
    }

    const validSecondary = branding.secondaryColor ? this.normalizeHex(branding.secondaryColor) : null;
    if (validSecondary) {
      root.style.setProperty('--brand-secondary', validSecondary);
      root.style.setProperty('--secondary', validSecondary);
    } else {
      root.style.removeProperty('--brand-secondary');
      root.style.removeProperty('--secondary');
    }
  }

  private normalizeHex(hex: string): string | null {
    const clean = hex.trim().replace(/^#/, '');
    if (/^[0-9a-fA-F]{3}$/.test(clean)) {
      return `#${clean[0]}${clean[0]}${clean[1]}${clean[1]}${clean[2]}${clean[2]}`.toLowerCase();
    }
    if (/^[0-9a-fA-F]{6}$/.test(clean)) {
      return `#${clean.toLowerCase()}`;
    }
    return null;
  }

  private generatePalette(hex: string): Record<number, string> {
    const base = this.hexToRgb(hex);
    if (!base) return {};

    const white = { r: 255, g: 255, b: 255 };
    const black = { r: 0, g: 0, b: 0 };

    const shades: Record<number, number> = {
      50: 0.95, 100: 0.9, 200: 0.75, 300: 0.6, 400: 0.3,
      500: 0,
      600: 0.15, 700: 0.3, 800: 0.5, 900: 0.65, 950: 0.8,
    };

    const palette: Record<number, string> = {};
    for (const [shade, mix] of Object.entries(shades)) {
      const num = Number(shade);
      const target = num <= 500 ? white : black;
      const r = Math.round(base.r + (target.r - base.r) * mix);
      const g = Math.round(base.g + (target.g - base.g) * mix);
      const b = Math.round(base.b + (target.b - base.b) * mix);
      palette[num] = `rgb(${r}, ${g}, ${b})`;
    }
    return palette;
  }

  private hexToRgb(hex: string): { r: number; g: number; b: number } | null {
    const normalized = this.normalizeHex(hex);
    if (!normalized) return null;
    const clean = normalized.slice(1);
    return {
      r: parseInt(clean.substring(0, 2), 16),
      g: parseInt(clean.substring(2, 4), 16),
      b: parseInt(clean.substring(4, 6), 16),
    };
  }

  private getContrastForeground(hex: string): string {
    const rgb = this.hexToRgb(hex);
    if (!rgb) return '#ffffff';
    const luminance = (0.299 * rgb.r + 0.587 * rgb.g + 0.114 * rgb.b) / 255;
    return luminance > 0.6 ? '#111827' : '#ffffff';
  }
}
