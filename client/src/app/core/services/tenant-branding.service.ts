import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '@env/environment';
import { catchError, of, tap } from 'rxjs';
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

/**
 * Service managing tenant white-label branding.
 * Dynamically computes PrimeNG Aura palette variables (50-950) from the tenant's primary hex color,
 * injects CSS custom properties into :root, updates the favicon, and exposes the active branding signal.
 */
@Injectable({
  providedIn: 'root'
})
export class TenantBrandingService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/api/tenants`;

  /**
   * The active branding configuration exposed as a reactive signal.
   */
  currentBranding = signal<TenantBrandingDto | null>(null);

  /**
   * Reactive branding token payload consumed by Fast UI's design-system provider.
   */
  fastBranding = signal<TenantBranding>({
    primary: '#4f46e5',
    onPrimary: '#ffffff',
  });

  /**
   * Unified Fast UI theme combining dynamic tenant branding with calibrated SaaS density/type tokens.
   */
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

  /**
   * Fetches branding metadata for a tenant slug and applies CSS variables globally.
   */
  applyBrandingForSlug(slug: string) {
    return this.http.get<ApiResponse<TenantBrandingDto>>(`${this.apiUrl}/branding/${slug}`).pipe(
      tap(response => {
        if (response.success && response.data) {
          this.currentBranding.set(response.data);
          this.applyCssVariables(response.data);
        }
      }),
      catchError(() => of(null))
    );
  }

  /**
   * Persists updated branding configurations (colors, logos, favicon).
   */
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

  /**
   * Fetches branding for the currently authenticated tenant by slug.
   */
  applyBrandingForAuthenticatedTenant(tenantSlug: string) {
    return this.applyBrandingForSlug(tenantSlug);
  }

  /**
   * Injects tenant brand colors into document root as CSS variables.
   * Generates shades 50-950 for PrimeNG Aura components and custom styles.
   */
  private applyCssVariables(branding: TenantBrandingDto): void {
    // SSR safe-guard: prevent DOM manipulation crashes when rendering on the Node.js server engine.
    if (typeof document === 'undefined') return;

    const root = document.documentElement;

    if (branding.primaryColor) {
      this.fastBranding.set({
        primary: branding.primaryColor,
        onPrimary: this.getContrastForeground(branding.primaryColor),
      });

      root.style.setProperty('--brand-primary', branding.primaryColor);
      root.style.setProperty('--primary', branding.primaryColor);

      const palette = this.generatePalette(branding.primaryColor);

      // Populate backwards-compatible custom property palette variables alongside Fast UI branding
      for (const [shade, value] of Object.entries(palette)) {
        root.style.setProperty(`--primary-${shade}`, value);
        root.style.setProperty(`--p-primary-${shade}`, value);
      }
      root.style.setProperty('--p-primary-color', branding.primaryColor);

      if (palette[700]) {
        root.style.setProperty('--primary-hover', palette[700]);
        root.style.setProperty('--brand-primary-hover', palette[700]);
      }
    }

    if (branding.secondaryColor) {
      root.style.setProperty('--brand-secondary', branding.secondaryColor);
      root.style.setProperty('--secondary', branding.secondaryColor);
    }
  }

  /**
   * Interpolates base color with white and black to generate balanced 50-950 palette shades.
   */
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
      const factor = mix;
      const r = Math.round(base.r + (target.r - base.r) * factor);
      const g = Math.round(base.g + (target.g - base.g) * factor);
      const b = Math.round(base.b + (target.b - base.b) * factor);
      palette[num] = `rgb(${r}, ${g}, ${b})`;
    }
    return palette;
  }

  private hexToRgb(hex: string): { r: number; g: number; b: number } | null {
    const clean = hex.replace('#', '');
    if (clean.length !== 6) return null;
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
