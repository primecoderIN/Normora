import { Injectable, PLATFORM_ID, computed, effect, inject } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { ThemeService } from './theme.service';
import { TenantBrandingService } from './tenant-branding.service';

const DEFAULT_PRIMARY_HEX = '#4f46e5';

/**
 * Keeps the browser tab favicon synchronized in real time with:
 * 1. Explicit custom tenant favicon uploads (highest precedence).
 * 2. Active Light / Dark theme selected in ThemeService.
 * 3. Active workspace brand primary color from TenantBrandingService.
 *
 * Replaces the `<link rel="icon">` node on updates so Chromium/Edge/Firefox repaint immediately.
 */
@Injectable({
  providedIn: 'root',
})
export class FaviconService {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly themeService = inject(ThemeService);
  private readonly brandingService = inject(TenantBrandingService);
  private readonly isBrowser = isPlatformBrowser(this.platformId);

  /** Computed favicon payload reflecting the active theme mode and workspace branding. */
  readonly activeFavicon = computed<{ href: string; isSvg: boolean }>(() => {
    const customUrl = this.brandingService.currentBranding()?.faviconUrl?.trim();
    if (customUrl) {
      let isSvg = false;
      try {
        const parsed = new URL(customUrl, 'https://normora.local');
        isSvg = parsed.pathname.toLowerCase().endsWith('.svg');
      } catch {
        isSvg = customUrl.toLowerCase().includes('.svg');
      }
      return { href: customUrl, isSvg };
    }

    const isDark = this.themeService.isDarkMode();
    const rawPrimary = this.brandingService.fastBranding().primary || DEFAULT_PRIMARY_HEX;
    return {
      href: this.buildThemeSvgDataUri(isDark, rawPrimary),
      isSvg: true,
    };
  });

  constructor() {
    if (!this.isBrowser) return;

    effect(() => {
      const { href, isSvg } = this.activeFavicon();
      this.applyFavicon(href, isSvg);
    });
  }

  /**
   * Builds a crisp, theme-aware Normora SVG data URI:
   * - Light mode: deep dark slate tile (#101d27) + luminous primary N + gold dot (#ffd400)
   * - Dark mode: crisp light slate tile (#f8fafc) + rich primary N + warm gold dot (#eab308)
   */
  private buildThemeSvgDataUri(isDark: boolean, primaryHex: string): string {
    const normalizedPrimary = this.normalizeHex(primaryHex) ?? DEFAULT_PRIMARY_HEX;

    const tileFill = isDark ? '#f8fafc' : '#101d27';
    const tileStroke = isDark ? 'rgba(15,23,42,0.12)' : 'rgba(255,255,255,0.14)';
    const letterFill = isDark
      ? this.ensureContrastOnLight(normalizedPrimary)
      : this.mixHex(normalizedPrimary, '#ffffff', 0.18);
    const dotFill = isDark ? '#eab308' : '#ffd400';

    const svg =
      `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'>` +
      `<rect x='0.5' y='0.5' width='31' height='31' rx='7.5' fill='${tileFill}' stroke='${tileStroke}' stroke-width='1'/>` +
      `<path d='M8.5 24V8h4.2l6.8 9.6V14.5h4V24h-4.2l-6.8-9.6V24h-4z' fill='${letterFill}'/>` +
      `<circle cx='21.5' cy='10.25' r='2.25' fill='${dotFill}'/>` +
      `</svg>`;

    return `data:image/svg+xml,${encodeURIComponent(svg)}`;
  }

  private applyFavicon(href: string, isSvg: boolean): void {
    if (typeof document === 'undefined' || !document.head) return;

    const existingLinks = document.head.querySelectorAll<HTMLLinkElement>('link[rel~="icon"]');
    existingLinks.forEach(link => link.remove());

    const link = document.createElement('link');
    link.rel = 'icon';
    if (isSvg) {
      link.type = 'image/svg+xml';
    }
    link.href = href;
    document.head.appendChild(link);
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

  private hexToRgb(hex: string): { r: number; g: number; b: number } {
    const clean = hex.replace('#', '');
    return {
      r: parseInt(clean.slice(0, 2), 16),
      g: parseInt(clean.slice(2, 4), 16),
      b: parseInt(clean.slice(4, 6), 16),
    };
  }

  private rgbToHex(r: number, g: number, b: number): string {
    const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
    return (
      '#' +
      [clamp(r), clamp(g), clamp(b)]
        .map(v => v.toString(16).padStart(2, '0'))
        .join('')
    );
  }

  private mixHex(baseHex: string, targetHex: string, ratio: number): string {
    const a = this.hexToRgb(baseHex);
    const b = this.hexToRgb(targetHex);
    return this.rgbToHex(
      a.r + (b.r - a.r) * ratio,
      a.g + (b.g - a.g) * ratio,
      a.b + (b.b - a.b) * ratio
    );
  }

  private ensureContrastOnLight(hex: string): string {
    const { r, g, b } = this.hexToRgb(hex);
    const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    return luminance > 0.65 ? this.mixHex(hex, '#0f172a', 0.35) : hex;
  }
}
