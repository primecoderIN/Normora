import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { FaviconService } from './favicon.service';
import { ThemeService } from './theme.service';
import { TenantBrandingService } from './tenant-branding.service';

describe('FaviconService', () => {
  let faviconService: FaviconService;
  let themeService: ThemeService;
  let brandingService: TenantBrandingService;

  beforeEach(() => {
    localStorage.clear();
    document.head.querySelectorAll('link[rel~="icon"]').forEach(el => el.remove());

    TestBed.configureTestingModule({
      providers: [provideHttpClient()],
    });
    themeService = TestBed.inject(ThemeService);
    brandingService = TestBed.inject(TenantBrandingService);
    faviconService = TestBed.inject(FaviconService);
  });

  it('renders dark-tile SVG favicon in light mode and flips to light-tile SVG favicon in dark mode', () => {
    themeService.setDarkMode(false);
    TestBed.flushEffects();

    let link = document.head.querySelector<HTMLLinkElement>('link[rel="icon"]');
    expect(link).toBeTruthy();
    expect(link?.type).toBe('image/svg+xml');
    expect(decodeURIComponent(link?.href ?? '')).toContain("fill='#101d27'");
    expect(decodeURIComponent(link?.href ?? '')).toContain("fill='#ffd400'");

    themeService.setDarkMode(true);
    TestBed.flushEffects();

    link = document.head.querySelector<HTMLLinkElement>('link[rel="icon"]');
    expect(decodeURIComponent(link?.href ?? '')).toContain("fill='#f8fafc'");
    expect(decodeURIComponent(link?.href ?? '')).toContain("fill='#4f46e5'");
    expect(decodeURIComponent(link?.href ?? '')).toContain("fill='#eab308'");
  });

  it('updates SVG monogram color when workspace primary branding changes and honors custom uploaded faviconUrl', () => {
    themeService.setDarkMode(true);
    brandingService.fastBranding.set({ primary: '#10b981', onPrimary: '#ffffff' });
    TestBed.flushEffects();

    let link = document.head.querySelector<HTMLLinkElement>('link[rel="icon"]');
    expect(decodeURIComponent(link?.href ?? '')).toContain("fill='#10b981'");

    brandingService.currentBranding.set({
      tenantId: 't-1',
      tenantName: 'Acme',
      primaryColor: '#10b981',
      secondaryColor: null,
      logoUrl: null,
      logoUrlDark: null,
      faviconUrl: 'https://cdn.example.com/acme-favicon.png',
    });
    TestBed.flushEffects();

    link = document.head.querySelector<HTMLLinkElement>('link[rel="icon"]');
    expect(link?.href).toBe('https://cdn.example.com/acme-favicon.png');
    expect(link?.getAttribute('type')).toBeNull();
    expect(faviconService.activeFavicon().isSvg).toBe(false);
  });
});
