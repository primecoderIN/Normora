import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, inject } from '@angular/core';
import { Router } from '@angular/router';
import { FastButtonComponent, FastIconComponent } from '@primecoderin/fast-ui-angular';
import { ArrowRight, CircleCheck, ShieldCheck } from 'lucide';
import { PUBLIC_CONTAINER, PUBLIC_CONTENT } from '../../data/public-content';
import { PublicSeoService } from '../../services/public-seo.service';
import { PublicFrameComponent } from '../../components/public-frame.component';
import { PublicSessionActionComponent } from '../../components/public-session-action.component';

/**
 * Server-rendered How It Works page (`/how-it-works`).
 * Details Normora's 4-stage ingestion, indexing, RAG, and governance lifecycle with HowTo JSON-LD.
 */
@Component({
  selector: 'app-public-how-it-works',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FastButtonComponent, FastIconComponent, PublicFrameComponent, PublicSessionActionComponent],
  template: `
    <app-public-frame currentPage="howItWorks">
      <!-- Hero Band -->
      <section class="border-b border-slate-200/80 dark:border-slate-800/80 bg-[radial-gradient(ellipse_at_top,color-mix(in_oklch,var(--color-primary-600)_10%,transparent),transparent_65%)] pt-10 pb-12 sm:pt-14 sm:pb-14">
        <div [class]="containerClass">
          <div class="max-w-4xl">
            <span class="inline-flex rounded-full border border-primary-500/25 bg-primary-500/10 px-3 py-1 text-xs font-semibold text-primary-700 dark:text-primary-300">
              {{ page.heroBadge }}
            </span>
            <h1 class="mt-4 text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white text-balance sm:text-4xl lg:text-5xl m-0">
              {{ page.heroTitle }}
            </h1>
            <p class="mt-4 max-w-3xl text-sm leading-relaxed text-slate-600 dark:text-slate-300 sm:text-base m-0">
              {{ page.heroSubtitle }}
            </p>
            <div class="mt-6 flex flex-wrap items-center gap-2.5">
              <app-public-session-action
                [signedOutLabel]="page.getStarted"
                [signedInLabel]="page.openWorkspace"
                variant="primary"
                size="medium"
                [showArrow]="true"
              />
              <fast-button
                variant="outline"
                size="medium"
                [trailingIcon]="arrowRightIcon"
                (clicked)="navigate('/features')"
              >
                {{ page.exploreFeatures }}
              </fast-button>
            </div>
          </div>
        </div>
      </section>

      <!-- 4-Step Pipeline Grid -->
      <section class="py-12 sm:py-16">
        <div [class]="containerClass">
          <div class="max-w-3xl">
            <h2 class="text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl m-0">
              {{ page.stepsTitle }}
            </h2>
            <p class="mt-2.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300 sm:text-base m-0">
              {{ page.stepsSubtitle }}
            </p>
          </div>

          <div class="mt-8 grid gap-5 md:grid-cols-2">
            @for (item of page.steps; track item.step) {
              <article class="flex flex-col justify-between rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs sm:p-7">
                <div>
                  <span class="inline-flex rounded-lg bg-primary-500/10 px-2.5 py-1 text-xs font-bold text-primary-700 dark:text-primary-300 tabular-nums">
                    {{ item.step }}
                  </span>
                  <h3 class="mt-3.5 text-lg font-bold tracking-tight text-slate-900 dark:text-white m-0">
                    {{ item.title }}
                  </h3>
                  <p class="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300 m-0">
                    {{ item.description }}
                  </p>
                </div>
                @if (item.detail) {
                  <p class="mt-5 mb-0 flex items-start gap-2 border-t border-slate-100 dark:border-slate-800 pt-4 text-xs font-medium text-slate-800 dark:text-slate-200">
                    <fast-icon [icon]="circleCheckIcon" className="mt-0.5 w-4 h-4 shrink-0 text-primary-600 dark:text-primary-400" />
                    <span>{{ item.detail }}</span>
                  </p>
                }
              </article>
            }
          </div>
        </div>
      </section>

      <!-- Security & Governance Guarantees -->
      <section id="security" class="scroll-mt-20 border-y border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 py-12 sm:py-16">
        <div [class]="containerClass">
          <div class="max-w-3xl">
            <h2 class="text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl m-0">
              {{ page.guaranteesTitle }}
            </h2>
            <p class="mt-2.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300 sm:text-base m-0">
              {{ page.guaranteesSubtitle }}
            </p>
          </div>

          <div class="mt-8 grid gap-5 md:grid-cols-3">
            @for (item of page.guarantees; track item.title) {
              <div class="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs sm:p-6">
                <div class="flex size-9 items-center justify-center rounded-lg bg-primary-500/10 text-primary-600 dark:text-primary-400">
                  <fast-icon [icon]="shieldCheckIcon" className="w-4 h-4" />
                </div>
                <h3 class="mt-4 text-base font-bold text-slate-900 dark:text-white m-0">{{ item.title }}</h3>
                <p class="mt-2 text-xs sm:text-sm leading-relaxed text-slate-600 dark:text-slate-300 m-0">
                  {{ item.description }}
                </p>
              </div>
            }
          </div>
        </div>
      </section>

      <!-- Bottom CTA -->
      <section class="py-12">
        <div [class]="containerClass">
          <div class="flex flex-col items-start justify-between gap-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-xs sm:flex-row sm:items-center sm:p-8">
            <div>
              <h2 class="text-xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-2xl m-0">
                {{ page.ctaTitle }}
              </h2>
              <p class="mt-1.5 max-w-2xl text-sm text-slate-600 dark:text-slate-300 m-0">
                {{ page.ctaSubtitle }}
              </p>
            </div>
            <div class="flex shrink-0 flex-wrap gap-2.5">
              <fast-button
                variant="primary"
                size="small"
                [trailingIcon]="arrowRightIcon"
                (clicked)="navigate('/features')"
              >
                {{ page.exploreFeatures }}
              </fast-button>
              <fast-button variant="outline" size="small" (clicked)="navigate('/faq')">
                {{ page.readFaq }}
              </fast-button>
            </div>
          </div>
        </div>
      </section>
    </app-public-frame>
  `,
})
export class PublicHowItWorksComponent implements OnInit {
  private readonly router = inject(Router);
  private readonly seo = inject(PublicSeoService);
  private readonly destroyRef = inject(DestroyRef);

  protected navigate(path: string): void {
    void this.router.navigate([path]);
  }

  protected readonly containerClass = PUBLIC_CONTAINER;
  protected readonly page = PUBLIC_CONTENT.howItWorksPage;

  protected readonly arrowRightIcon = ArrowRight;
  protected readonly circleCheckIcon = CircleCheck;
  protected readonly shieldCheckIcon = ShieldCheck;

  ngOnInit(): void {
    this.seo.apply(
      {
        title: this.page.metaTitle,
        description: this.page.metaDescription,
        jsonLdId: 'how-it-works',
        jsonLd: {
          '@context': 'https://schema.org',
          '@type': 'HowTo',
          name: this.page.heroTitle,
          description: this.page.metaDescription,
          step: this.page.steps.map((s, idx) => ({
            '@type': 'HowToStep',
            position: idx + 1,
            name: s.title,
            text: s.description,
          })),
        },
      },
      this.destroyRef
    );
  }
}
