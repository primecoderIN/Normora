import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { FastButtonComponent, FastIconComponent } from '@primecoderin/fast-ui-angular';
import { ArrowRight, CircleCheck } from 'lucide';
import { PUBLIC_CONTAINER, PUBLIC_CONTENT } from '../../data/public-content';
import { PublicSeoService } from '../../services/public-seo.service';
import { PublicFrameComponent } from '../../components/public-frame.component';
import { PublicSessionActionComponent } from '../../components/public-session-action.component';
import { FeaturePreviewsComponent } from '../../components/feature-previews.component';

/**
 * Server-rendered dedicated Features tour page (`/features`).
 * Uses alternating 5/7 text-and-preview showcase sections plus a 3-role Capability Matrix table.
 */
@Component({
  selector: 'app-public-features',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    FastButtonComponent,
    FastIconComponent,
    PublicFrameComponent,
    PublicSessionActionComponent,
    FeaturePreviewsComponent,
  ],
  template: `
    <app-public-frame currentPage="features">
      <!-- Features Hero + Jump Pills -->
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
              <fast-button variant="outline" size="medium" (clicked)="navigate('/faq')">
                {{ page.readFaq }}
              </fast-button>
            </div>
          </div>

          <!-- Anchor Jump Pills -->
          <nav aria-label="Feature sections" class="mt-8 flex flex-wrap items-center gap-2">
            @for (section of page.sections; track section.id) {
              <a
                [routerLink]="[]"
                [fragment]="section.id"
                class="rounded-full border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-1 text-xs font-medium text-slate-600 dark:text-slate-300 transition-colors hover:border-primary-400 hover:text-primary-600 dark:hover:text-primary-400 no-underline"
              >
                {{ section.badge }}
              </a>
            }
          </nav>
        </div>
      </section>

      <!-- Alternating 5/7 Feature Showcases -->
      <div class="divide-y divide-slate-200/80 dark:divide-slate-800">
        @for (section of page.sections; track section.id; let idx = $index) {
          <section
            [id]="section.id"
            class="scroll-mt-20 py-12 sm:py-16"
            [class.bg-slate-50/50]="idx % 2 === 1"
            [class.dark:bg-slate-900/35]="idx % 2 === 1"
          >
            <div [class]="containerClass + ' grid items-center gap-8 sm:gap-10 lg:grid-cols-12 xl:gap-12'">
              <div class="min-w-0 lg:col-span-5" [class.lg:order-2]="idx % 2 === 1">
                <span class="inline-flex rounded-full bg-primary-500/10 px-3 py-1 text-xs font-semibold text-primary-700 dark:text-primary-300">
                  {{ section.badge }}
                </span>
                <h2 class="mt-3 text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl m-0">
                  {{ section.title }}
                </h2>
                <p class="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300 sm:text-base m-0">
                  {{ section.summary }}
                </p>
                <ul class="mt-5 space-y-2.5 text-sm list-none p-0 m-0">
                  @for (bullet of section.highlights; track bullet) {
                    <li class="flex items-start gap-2.5 text-slate-700 dark:text-slate-200">
                      <fast-icon [icon]="circleCheckIcon" className="mt-0.5 w-4 h-4 shrink-0 text-primary-600 dark:text-primary-400" />
                      <span>{{ bullet }}</span>
                    </li>
                  }
                </ul>
              </div>

              <div class="min-w-0 lg:col-span-7" [class.lg:order-1]="idx % 2 === 1">
                <app-feature-previews [kind]="section.previewKind" />
              </div>
            </div>
          </section>
        }
      </div>

      <!-- Capability Matrix Table -->
      <section class="border-t border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 py-12 sm:py-16">
        <div [class]="containerClass">
          <div class="max-w-3xl">
            <h2 class="text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl m-0">
              {{ page.matrixTitle }}
            </h2>
            <p class="mt-2.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300 sm:text-base m-0">
              {{ page.matrixSubtitle }}
            </p>
          </div>

          <div class="mt-7 overflow-x-auto rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs custom-scrollbar">
            <table class="w-full min-w-160 border-collapse text-left text-sm">
              <thead>
                <tr class="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 text-xs font-semibold tracking-wide text-slate-500 dark:text-slate-400 uppercase">
                  <th class="px-5 py-3.5">{{ page.matrixHeaders.capability }}</th>
                  <th class="px-5 py-3.5">{{ page.matrixHeaders.employeePortal }}</th>
                  <th class="px-5 py-3.5">{{ page.matrixHeaders.employerConsole }}</th>
                  <th class="px-5 py-3.5">{{ page.matrixHeaders.aiCopilot }}</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
                @for (row of page.matrixRows; track row.capability) {
                  <tr class="align-top">
                    <th scope="row" class="px-5 py-3.5 font-semibold text-slate-900 dark:text-white">
                      {{ row.capability }}
                    </th>
                    <td class="px-5 py-3.5 text-slate-600 dark:text-slate-300">{{ row.employeePortal }}</td>
                    <td class="px-5 py-3.5 text-slate-600 dark:text-slate-300">{{ row.employerConsole }}</td>
                    <td class="px-5 py-3.5 text-slate-600 dark:text-slate-300">{{ row.aiCopilot }}</td>
                  </tr>
                }
              </tbody>
            </table>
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
              <app-public-session-action
                [signedOutLabel]="page.getStarted"
                [signedInLabel]="page.openWorkspace"
                variant="primary"
                size="small"
                [showArrow]="true"
              />
              <fast-button
                variant="outline"
                size="small"
                [trailingIcon]="arrowRightIcon"
                (clicked)="navigate('/how-it-works')"
              >
                {{ page.howItWorksCta }}
              </fast-button>
            </div>
          </div>
        </div>
      </section>
    </app-public-frame>
  `,
})
export class PublicFeaturesComponent implements OnInit {
  private readonly router = inject(Router);
  private readonly seo = inject(PublicSeoService);
  private readonly destroyRef = inject(DestroyRef);

  protected navigate(path: string): void {
    void this.router.navigate([path]);
  }

  protected readonly containerClass = PUBLIC_CONTAINER;
  protected readonly page = PUBLIC_CONTENT.featuresPage;

  protected readonly arrowRightIcon = ArrowRight;
  protected readonly circleCheckIcon = CircleCheck;

  ngOnInit(): void {
    this.seo.apply(
      {
        title: this.page.metaTitle,
        description: this.page.metaDescription,
        jsonLdId: 'features',
        jsonLd: {
          '@context': 'https://schema.org',
          '@type': 'ItemList',
          name: this.page.heroTitle,
          itemListElement: this.page.sections.map((s, idx) => ({
            '@type': 'ListItem',
            position: idx + 1,
            name: s.title,
            description: s.summary,
          })),
        },
      },
      this.destroyRef
    );
  }
}
