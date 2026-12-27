import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  FastButtonComponent,
  FastDrawerComponent,
  FastTooltipComponent,
} from '@primecoderin/fast-ui-angular';
import { FastBackToTopComponent } from '@primecoderin/fast-ui-angular/data';
import { Menu, Moon, Sparkles, Sun } from 'lucide';
import { ThemeService } from '@core/services/theme.service';
import { BrandMarkComponent } from '@shared/components/brand-mark/brand-mark.component';
import { PUBLIC_CONTAINER, PUBLIC_CONTENT, PublicRouteKey } from '../data/public-content';
import { PublicSessionActionComponent } from './public-session-action.component';

interface PublicNavEntry {
  key: 'howItWorks' | 'features' | 'faq' | 'contact';
  route: string;
  label: string;
}

/**
 * Shared public site shell with sticky frosted header, light/dark toggle,
 * session-aware action button, slide-out Fast UI mobile drawer, and 4-column semantic footer.
 */
@Component({
  selector: 'app-public-frame',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    FastBackToTopComponent,
    FastButtonComponent,
    FastDrawerComponent,
    FastTooltipComponent,
    BrandMarkComponent,
    PublicSessionActionComponent,
  ],
  template: `
    <div class="flex min-h-svh flex-col bg-[#fafcff] dark:bg-slate-950 text-slate-900 dark:text-slate-50 antialiased">
      <!-- Sticky Header -->
      <header class="sticky top-0 z-30 border-b border-slate-200/80 dark:border-slate-800/80 bg-white/85 dark:bg-slate-950/85 backdrop-blur-md">
        <div [class]="containerClass + ' flex h-15 items-center justify-between gap-2 sm:gap-4'">
          <a
            routerLink="/"
            class="flex min-w-0 items-center gap-2 font-semibold tracking-tight text-slate-900 dark:text-white no-underline sm:gap-2.5"
          >
            <app-brand-mark sizeClass="size-8" />
            <span class="truncate text-sm font-bold sm:text-base">{{ content.brand.name }}</span>
          </a>

          <!-- Desktop Nav -->
          <nav aria-label="Primary public navigation" class="hidden items-center gap-1 lg:flex">
            @for (item of navEntries; track item.key) {
              <a
                [routerLink]="item.route"
                [attr.aria-current]="currentPage() === item.key ? 'page' : null"
                class="rounded-lg px-3 py-1.5 text-sm whitespace-nowrap transition-colors no-underline"
                [class.bg-primary-50]="currentPage() === item.key"
                [class.dark:bg-primary-950/60]="currentPage() === item.key"
                [class.font-semibold]="currentPage() === item.key"
                [class.text-primary-700]="currentPage() === item.key"
                [class.dark:text-primary-300]="currentPage() === item.key"
                [class.text-slate-600]="currentPage() !== item.key"
                [class.dark:text-slate-300]="currentPage() !== item.key"
                [class.hover:bg-slate-100]="currentPage() !== item.key"
                [class.dark:hover:bg-slate-800/70]="currentPage() !== item.key"
                [class.hover:text-slate-900]="currentPage() !== item.key"
                [class.dark:hover:text-white]="currentPage() !== item.key"
              >
                {{ item.label }}
              </a>
            }
          </nav>

          <!-- Header Actions -->
          <div class="flex shrink-0 items-center gap-1.5">
            <fast-tooltip
              [content]="themeService.isDarkMode() ? 'Switch to light mode' : 'Switch to dark mode'"
              placement="bottom"
            >
              <fast-button
                variant="icon"
                size="small"
                [iconOnly]="true"
                [icon]="themeService.isDarkMode() ? moonIcon : sunIcon"
                [ariaLabel]="themeService.isDarkMode() ? 'Switch to light mode' : 'Switch to dark mode'"
                (clicked)="themeService.toggleTheme()"
              />
            </fast-tooltip>

            <app-public-session-action
              [signedOutLabel]="content.nav.signIn"
              [signedInLabel]="content.nav.openWorkspace"
              variant="primary"
              size="small"
            />

            <div class="lg:hidden">
              <fast-button
                variant="icon"
                size="small"
                [iconOnly]="true"
                [icon]="menuIcon"
                [ariaLabel]="content.nav.menuLabel"
                (clicked)="mobileNavOpen.set(true)"
              />
            </div>
          </div>
        </div>
      </header>

      <!-- Mobile Navigation Drawer -->
      <fast-drawer
        [open]="mobileNavOpen()"
        (openChange)="mobileNavOpen.set($event)"
        [title]="content.brand.name"
        description="Enterprise AI Knowledge Workspace"
        [icon]="sparklesIcon"
        side="end"
        padding="none"
      >
        <nav aria-label="Mobile public navigation" class="flex flex-col gap-1 p-3">
          <a
            routerLink="/"
            [attr.aria-current]="currentPage() === 'landing' ? 'page' : null"
            (click)="mobileNavOpen.set(false)"
            class="rounded-lg px-3.5 py-2.5 text-sm transition-colors no-underline"
            [class.bg-primary-50]="currentPage() === 'landing'"
            [class.dark:bg-primary-950/60]="currentPage() === 'landing'"
            [class.font-semibold]="currentPage() === 'landing'"
            [class.text-primary-700]="currentPage() === 'landing'"
            [class.dark:text-primary-300]="currentPage() === 'landing'"
            [class.text-slate-700]="currentPage() !== 'landing'"
            [class.dark:text-slate-200]="currentPage() !== 'landing'"
            [class.hover:bg-slate-100]="currentPage() !== 'landing'"
            [class.dark:hover:bg-slate-800]="currentPage() !== 'landing'"
          >
            {{ content.footer.home }}
          </a>
          @for (item of navEntries; track item.key) {
            <a
              [routerLink]="item.route"
              [attr.aria-current]="currentPage() === item.key ? 'page' : null"
              (click)="mobileNavOpen.set(false)"
              class="rounded-lg px-3.5 py-2.5 text-sm transition-colors no-underline"
              [class.bg-primary-50]="currentPage() === item.key"
              [class.dark:bg-primary-950/60]="currentPage() === item.key"
              [class.font-semibold]="currentPage() === item.key"
              [class.text-primary-700]="currentPage() === item.key"
              [class.dark:text-primary-300]="currentPage() === item.key"
              [class.text-slate-700]="currentPage() !== item.key"
              [class.dark:text-slate-200]="currentPage() !== item.key"
              [class.hover:bg-slate-100]="currentPage() !== item.key"
              [class.dark:hover:bg-slate-800]="currentPage() !== item.key"
            >
              {{ item.label }}
            </a>
          }

          <div class="mt-3 flex flex-col gap-1 border-t border-slate-200 dark:border-slate-800 pt-3">
            <a
              routerLink="/privacy-policy"
              [attr.aria-current]="currentPage() === 'privacy' ? 'page' : null"
              (click)="mobileNavOpen.set(false)"
              class="rounded-lg px-3.5 py-2 text-xs transition-colors no-underline"
              [class.bg-primary-50]="currentPage() === 'privacy'"
              [class.dark:bg-primary-950/60]="currentPage() === 'privacy'"
              [class.font-semibold]="currentPage() === 'privacy'"
              [class.text-primary-700]="currentPage() === 'privacy'"
              [class.dark:text-primary-300]="currentPage() === 'privacy'"
              [class.text-slate-500]="currentPage() !== 'privacy'"
              [class.dark:text-slate-400]="currentPage() !== 'privacy'"
              [class.hover:bg-slate-100]="currentPage() !== 'privacy'"
              [class.dark:hover:bg-slate-800]="currentPage() !== 'privacy'"
            >
              {{ content.footer.privacy }}
            </a>
            <a
              routerLink="/terms-of-service"
              [attr.aria-current]="currentPage() === 'terms' ? 'page' : null"
              (click)="mobileNavOpen.set(false)"
              class="rounded-lg px-3.5 py-2 text-xs transition-colors no-underline"
              [class.bg-primary-50]="currentPage() === 'terms'"
              [class.dark:bg-primary-950/60]="currentPage() === 'terms'"
              [class.font-semibold]="currentPage() === 'terms'"
              [class.text-primary-700]="currentPage() === 'terms'"
              [class.dark:text-primary-300]="currentPage() === 'terms'"
              [class.text-slate-500]="currentPage() !== 'terms'"
              [class.dark:text-slate-400]="currentPage() !== 'terms'"
              [class.hover:bg-slate-100]="currentPage() !== 'terms'"
              [class.dark:hover:bg-slate-800]="currentPage() !== 'terms'"
            >
              {{ content.footer.terms }}
            </a>
          </div>
        </nav>
      </fast-drawer>

      <!-- Main Page Content -->
      <main class="min-w-0 flex-1">
        <ng-content />
      </main>

      <!-- 4-Column Semantic Footer -->
      <footer class="border-t border-slate-200/80 dark:border-slate-800/80 bg-slate-50/70 dark:bg-slate-900/40">
        <div [class]="containerClass + ' grid gap-8 py-10 text-sm sm:grid-cols-2 sm:gap-10 sm:py-12 lg:grid-cols-4'">
          <div class="flex flex-col gap-3 sm:col-span-2 lg:col-span-1">
            <a
              routerLink="/"
              class="flex items-center gap-2 font-bold text-slate-900 dark:text-white no-underline"
            >
              <app-brand-mark sizeClass="size-7" />
              <span>{{ content.brand.name }}</span>
            </a>
            <p class="text-xs leading-relaxed text-slate-500 dark:text-slate-400 m-0">
              {{ content.brand.tagline }}
            </p>
            <p class="text-xs text-slate-400 dark:text-slate-500 m-0">
              {{ content.brand.rights }}
            </p>
          </div>

          @for (col of footerColumns; track col.heading) {
            <div class="flex flex-col gap-2.5">
              <p class="text-xs font-semibold tracking-wider text-slate-900 dark:text-slate-100 uppercase m-0">
                {{ col.heading }}
              </p>
              <ul class="flex flex-col gap-2 text-xs text-slate-500 dark:text-slate-400 list-none p-0 m-0">
                @for (item of col.links; track item.route) {
                  <li>
                    <a
                      [routerLink]="item.route"
                      class="text-slate-500 dark:text-slate-400 transition-colors hover:text-slate-900 dark:hover:text-white no-underline"
                    >
                      {{ item.label }}
                    </a>
                  </li>
                }
              </ul>
            </div>
          }
        </div>
      </footer>

      <fast-back-to-top
        position="bottom-end"
        [visibilityHeight]="400"
        label="Back to top"
      />
    </div>
  `,
})
export class PublicFrameComponent {
  protected readonly themeService = inject(ThemeService);
  protected readonly containerClass = PUBLIC_CONTAINER;
  protected readonly content = PUBLIC_CONTENT;

  protected readonly menuIcon = Menu;
  protected readonly sunIcon = Sun;
  protected readonly moonIcon = Moon;
  protected readonly sparklesIcon = Sparkles;

  currentPage = input.required<PublicRouteKey>();
  mobileNavOpen = signal(false);

  protected readonly navEntries: readonly PublicNavEntry[] = [
    { key: 'howItWorks', route: '/how-it-works', label: PUBLIC_CONTENT.nav.howItWorks },
    { key: 'features', route: '/features', label: PUBLIC_CONTENT.nav.features },
    { key: 'faq', route: '/faq', label: PUBLIC_CONTENT.nav.faq },
    { key: 'contact', route: '/contact', label: PUBLIC_CONTENT.nav.contact },
  ];

  protected readonly footerColumns = [
    {
      heading: PUBLIC_CONTENT.footer.productHeading,
      links: [
        { route: '/', label: PUBLIC_CONTENT.footer.home },
        { route: '/how-it-works', label: PUBLIC_CONTENT.footer.howItWorks },
        { route: '/features', label: PUBLIC_CONTENT.footer.features },
      ],
    },
    {
      heading: PUBLIC_CONTENT.footer.supportHeading,
      links: [
        { route: '/faq', label: PUBLIC_CONTENT.footer.faq },
        { route: '/contact', label: PUBLIC_CONTENT.footer.contact },
      ],
    },
    {
      heading: PUBLIC_CONTENT.footer.legalHeading,
      links: [
        { route: '/privacy-policy', label: PUBLIC_CONTENT.footer.privacy },
        { route: '/terms-of-service', label: PUBLIC_CONTENT.footer.terms },
      ],
    },
  ] as const;
}
