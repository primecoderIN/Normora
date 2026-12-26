import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { FastButtonComponent, FastIconComponent } from '@primecoderin/fast-ui-angular';
import { ArrowRight, CircleCheck, Lock, Sparkles } from 'lucide';
import { PUBLIC_CONTAINER, PUBLIC_CONTENT } from '../../data/public-content';
import { PublicSeoService } from '../../services/public-seo.service';
import { PublicFrameComponent } from '../../components/public-frame.component';
import { PublicSessionActionComponent } from '../../components/public-session-action.component';
import { HeroWalkthroughComponent } from '../../components/hero-walkthrough.component';

/**
 * Server-rendered public Landing page (`/`).
 * Features a 12-column split hero with an interactive 5-chapter product walkthrough player,
 * four clickable pillar cards, a 3-step workflow band, BFF security highlight, and bottom CTA.
 */
@Component({
  selector: 'app-public-landing',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    FastButtonComponent,
    FastIconComponent,
    PublicFrameComponent,
    PublicSessionActionComponent,
    HeroWalkthroughComponent,
  ],
  template: `
    <app-public-frame currentPage="landing">
      <!-- 12-Column Split Hero -->
      <section class="relative overflow-hidden border-b border-slate-200/80 dark:border-slate-800/80 bg-[radial-gradient(ellipse_at_top,color-mix(in_oklch,var(--color-primary-600)_11%,transparent),transparent_65%)] py-10 sm:py-14 lg:py-18">
        <div [class]="containerClass + ' grid items-center gap-8 sm:gap-10 xl:grid-cols-12 xl:gap-12'">
          <!-- Left Copy Column -->
          <div class="flex min-w-0 flex-col items-start text-left xl:col-span-5">
            <span class="inline-flex max-w-full items-center gap-1.5 rounded-full border border-primary-500/25 bg-primary-500/10 px-3 py-1 text-xs font-semibold text-primary-700 dark:text-primary-300">
              <fast-icon [icon]="sparklesIcon" className="w-3.5 h-3.5 shrink-0" />
              <span>{{ landing.badge }}</span>
            </span>

            <h1 class="mt-4 text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white text-balance sm:text-4xl xl:text-[2.85rem] xl:leading-[1.12] m-0">
              {{ landing.heroTitle }}
            </h1>

            <p class="mt-4 text-sm leading-relaxed text-slate-600 dark:text-slate-300 text-pretty sm:text-base m-0">
              {{ landing.heroSubtitle }}
            </p>

            <div class="mt-6 flex flex-wrap items-center gap-2.5">
              <app-public-session-action
                [signedOutLabel]="landing.primaryCta"
                [signedInLabel]="landing.openWorkspaceCta"
                variant="primary"
                size="medium"
                [showArrow]="true"
              />
              <fast-button
                variant="outline"
                size="medium"
                [trailingIcon]="arrowRightIcon"
                (clicked)="navigate('/how-it-works')"
              >
                {{ landing.secondaryCta }}
              </fast-button>
            </div>

            <ul class="mt-6 grid w-full gap-x-4 gap-y-2 text-xs font-medium text-slate-500 dark:text-slate-400 sm:grid-cols-2 list-none p-0 m-0">
              @for (item of landing.trustStrip; track item) {
                <li class="inline-flex items-center gap-1.5">
                  <fast-icon [icon]="circleCheckIcon" className="w-3.5 h-3.5 shrink-0 text-primary-600 dark:text-primary-400" />
                  <span>{{ item }}</span>
                </li>
              }
            </ul>
          </div>

          <!-- Right Interactive Walkthrough Column -->
          <div class="min-w-0 xl:col-span-7">
            <app-hero-walkthrough />
          </div>
        </div>
      </section>

      <!-- 4 Product Pillar Cards -->
      <section class="bg-slate-50/70 dark:bg-slate-900/40 py-12 sm:py-16">
        <div [class]="containerClass">
          <div class="max-w-3xl">
            <h2 class="text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl m-0">
              {{ landing.pillarsTitle }}
            </h2>
            <p class="mt-2.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300 sm:text-base m-0">
              {{ landing.pillarsSubtitle }}
            </p>
          </div>

          <div class="mt-8 grid gap-4 sm:mt-9 sm:grid-cols-2 lg:grid-cols-4">
            @for (pillar of landing.pillars; track pillar.title) {
              <a
                [routerLink]="pillar.route"
                [fragment]="pillar.fragment"
                class="group flex min-w-0 flex-col justify-between rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs transition-[box-shadow,border-color] hover:border-primary-400/60 dark:hover:border-primary-500/60 hover:shadow-md no-underline"
              >
                <div>
                  <p class="text-[11px] font-bold tracking-wider text-primary-600 dark:text-primary-400 uppercase m-0">
                    {{ pillar.eyebrow }}
                  </p>
                  <h3 class="mt-2 text-base font-bold tracking-tight text-slate-900 dark:text-white m-0">
                    {{ pillar.title }}
                  </h3>
                  <p class="mt-2 text-xs sm:text-sm leading-relaxed text-slate-600 dark:text-slate-400 m-0">
                    {{ pillar.description }}
                  </p>
                </div>
                <div class="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-primary-600 dark:text-primary-400">
                  <span>{{ pillar.linkLabel }}</span>
                  <fast-icon [icon]="arrowRightIcon" className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                </div>
              </a>
            }
          </div>
        </div>
      </section>

      <!-- 3-Step Workflow Band -->
      <section class="border-t border-slate-200/80 dark:border-slate-800 py-12 sm:py-16">
        <div [class]="containerClass">
          <div class="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
            <div class="min-w-0 max-w-3xl">
              <h2 class="text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl m-0">
                {{ landing.workflowTitle }}
              </h2>
              <p class="mt-2.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300 sm:text-base m-0">
                {{ landing.workflowSubtitle }}
              </p>
            </div>
            <fast-button
              variant="outline"
              size="small"
              [trailingIcon]="arrowRightIcon"
              className="shrink-0"
              (clicked)="navigate('/how-it-works')"
            >
              {{ landing.workflowCta }}
            </fast-button>
          </div>

          <div class="mt-8 grid gap-4 sm:mt-9 md:grid-cols-3 md:gap-5">
            @for (step of landing.workflowSteps; track step.step) {
              <div class="min-w-0 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs">
                <span class="inline-flex rounded-lg bg-primary-500/10 px-2.5 py-1 text-xs font-bold text-primary-700 dark:text-primary-300 tabular-nums">
                  {{ step.step }}
                </span>
                <h3 class="mt-3.5 text-base font-bold text-slate-900 dark:text-white m-0">
                  {{ step.title }}
                </h3>
                <p class="mt-2 text-xs sm:text-sm leading-relaxed text-slate-600 dark:text-slate-400 m-0">
                  {{ step.description }}
                </p>
              </div>
            }
          </div>
        </div>
      </section>

      <!-- Security & BFF Architecture Spotlight -->
      <section class="border-y border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 py-12">
        <div [class]="containerClass">
          <div class="flex flex-col items-start justify-between gap-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-xs sm:p-8 lg:flex-row lg:items-center">
            <div class="max-w-3xl">
              <div class="inline-flex items-center gap-1.5 text-xs font-semibold text-primary-600 dark:text-primary-400">
                <fast-icon [icon]="lockIcon" className="w-3.5 h-3.5" />
                <span>{{ landing.securityBanner.badge }}</span>
              </div>
              <h2 class="mt-2 text-xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-2xl m-0">
                {{ landing.securityBanner.title }}
              </h2>
              <p class="mt-2 text-xs sm:text-sm leading-relaxed text-slate-600 dark:text-slate-300 m-0">
                {{ landing.securityBanner.subtitle }}
              </p>
            </div>
            <div class="flex shrink-0 flex-wrap gap-2.5">
              <fast-button
                variant="outline"
                size="small"
                [trailingIcon]="arrowRightIcon"
                (clicked)="navigate('/how-it-works', 'security')"
              >
                {{ landing.securityBanner.primaryCta }}
              </fast-button>
              <fast-button variant="subtle" size="small" (clicked)="navigate('/privacy-policy')">
                {{ landing.securityBanner.secondaryCta }}
              </fast-button>
            </div>
          </div>
        </div>
      </section>

      <!-- Bottom Gradient CTA -->
      <section class="py-12 sm:py-16">
        <div [class]="containerClass">
          <div class="rounded-2xl bg-linear-to-br from-primary-600 via-indigo-600 to-purple-700 p-6 text-white shadow-lg shadow-primary-500/20 sm:p-10">
            <div class="flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-center">
              <div class="max-w-2xl">
                <h2 class="text-2xl font-bold tracking-tight sm:text-3xl m-0">
                  {{ landing.ctaTitle }}
                </h2>
                <p class="mt-2.5 text-sm leading-relaxed text-white/90 sm:text-base m-0">
                  {{ landing.ctaSubtitle }}
                </p>
              </div>
              <div class="flex flex-wrap items-center gap-3">
                <app-public-session-action
                  [signedOutLabel]="landing.primaryCta"
                  [signedInLabel]="landing.openWorkspaceCta"
                  variant="outline"
                  size="medium"
                  [showArrow]="true"
                  className="bg-white! text-primary-700! border-white! hover:bg-primary-50!"
                />
                <fast-button
                  variant="outline"
                  size="medium"
                  className="border-white/40! bg-white/10! text-white! hover:bg-white/20! hover:border-white/60!"
                  (clicked)="navigate('/faq')"
                >
                  {{ landing.ctaSecondary }}
                </fast-button>
              </div>
            </div>
          </div>
        </div>
      </section>
    </app-public-frame>
  `,
})
export class PublicLandingComponent implements OnInit {
  private readonly router = inject(Router);
  private readonly seo = inject(PublicSeoService);
  private readonly destroyRef = inject(DestroyRef);

  protected navigate(path: string, fragment?: string): void {
    void this.router.navigate([path], fragment ? { fragment } : undefined);
  }

  protected readonly containerClass = PUBLIC_CONTAINER;
  protected readonly landing = PUBLIC_CONTENT.landing;

  protected readonly arrowRightIcon = ArrowRight;
  protected readonly circleCheckIcon = CircleCheck;
  protected readonly lockIcon = Lock;
  protected readonly sparklesIcon = Sparkles;

  ngOnInit(): void {
    this.seo.apply(
      {
        title: this.landing.metaTitle,
        description: this.landing.metaDescription,
        jsonLdId: 'landing',
        jsonLd: {
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'Organization',
              name: PUBLIC_CONTENT.brand.name,
              description: PUBLIC_CONTENT.brand.tagline,
            },
            {
              '@type': 'SoftwareApplication',
              name: PUBLIC_CONTENT.brand.name,
              applicationCategory: 'BusinessApplication',
              operatingSystem: 'Web',
              description: this.landing.metaDescription,
              offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
              featureList: PUBLIC_CONTENT.featuresPage.sections.map(s => s.title),
            },
          ],
        },
      },
      this.destroyRef
    );
  }
}
