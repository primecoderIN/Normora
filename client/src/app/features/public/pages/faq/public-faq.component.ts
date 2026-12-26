import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { FastButtonComponent, FastIconComponent } from '@primecoderin/fast-ui-angular';
import { ArrowRight, ChevronDown, HelpCircle } from 'lucide';
import { PUBLIC_CONTAINER, PUBLIC_CONTENT } from '../../data/public-content';
import { PublicSeoService } from '../../services/public-seo.service';
import { PublicFrameComponent } from '../../components/public-frame.component';

/**
 * Server-rendered categorized FAQ page (`/faq`).
 * Pairs a sticky left topic navigator with native collapsible Q&A panels and FAQPage JSON-LD.
 */
@Component({
  selector: 'app-public-faq',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, FastButtonComponent, FastIconComponent, PublicFrameComponent],
  template: `
    <app-public-frame currentPage="faq">
      <!-- Hero Band -->
      <section class="border-b border-slate-200/80 dark:border-slate-800/80 bg-[radial-gradient(ellipse_at_top,color-mix(in_oklch,var(--color-primary-600)_10%,transparent),transparent_65%)] pt-10 pb-10 sm:pt-14">
        <div [class]="containerClass">
          <div class="max-w-4xl">
            <span class="inline-flex items-center gap-1.5 rounded-full border border-primary-500/25 bg-primary-500/10 px-3 py-1 text-xs font-semibold text-primary-700 dark:text-primary-300">
              <fast-icon [icon]="helpIcon" className="w-3.5 h-3.5" />
              <span>{{ page.heroBadge }}</span>
            </span>
            <h1 class="mt-4 text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white text-balance sm:text-4xl lg:text-5xl m-0">
              {{ page.heroTitle }}
            </h1>
            <p class="mt-4 max-w-3xl text-sm leading-relaxed text-slate-600 dark:text-slate-300 sm:text-base m-0">
              {{ page.heroSubtitle }}
            </p>
          </div>

          <!-- Mobile Topic Pills -->
          <nav aria-label="FAQ topics" class="mt-7 flex flex-wrap items-center gap-2 lg:hidden">
            @for (cat of page.categories; track cat.id) {
              <a
                [routerLink]="[]"
                [fragment]="cat.id"
                class="rounded-full border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-1 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-primary-600 dark:hover:text-primary-400 no-underline"
              >
                {{ cat.title }}
              </a>
            }
          </nav>
        </div>
      </section>

      <!-- Sticky Navigator + Q&A Content -->
      <section class="py-12">
        <div [class]="containerClass + ' grid gap-10 lg:grid-cols-12'">
          <aside class="hidden lg:col-span-4 lg:block">
            <div class="sticky top-22 flex flex-col gap-5">
              <nav aria-label="FAQ categories" class="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-xs">
                <ul class="space-y-1 text-sm list-none p-0 m-0">
                  @for (cat of page.categories; track cat.id) {
                    <li>
                      <a
                        [routerLink]="[]"
                        [fragment]="cat.id"
                        class="block rounded-lg px-3 py-2 text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-300 transition-colors hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-primary-600 dark:hover:text-primary-400 no-underline"
                      >
                        {{ cat.title }}
                      </a>
                    </li>
                  }
                </ul>
              </nav>

              <div class="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 p-5">
                <h2 class="text-sm font-bold tracking-tight text-slate-900 dark:text-white m-0">
                  {{ page.ctaTitle }}
                </h2>
                <p class="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400 m-0">
                  {{ page.ctaSubtitle }}
                </p>
                <div class="mt-4 flex flex-wrap gap-2">
                  <fast-button variant="primary" size="small" (clicked)="navigate('/contact')">
                    {{ page.contactCta }}
                  </fast-button>
                  <fast-button
                    variant="outline"
                    size="small"
                    [trailingIcon]="arrowRightIcon"
                    (clicked)="navigate('/features')"
                  >
                    {{ page.featuresCta }}
                  </fast-button>
                </div>
              </div>
            </div>
          </aside>

          <div class="min-w-0 space-y-10 lg:col-span-8">
            @for (category of page.categories; track category.id) {
              <section [id]="category.id" class="scroll-mt-22">
                <h2 class="text-xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-2xl m-0">
                  {{ category.title }}
                </h2>
                <p class="mt-1 text-xs sm:text-sm text-slate-500 dark:text-slate-400 m-0">
                  {{ category.description }}
                </p>

                <div class="mt-4 divide-y divide-slate-200/80 dark:divide-slate-800 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs">
                  @for (item of category.items; track item.question) {
                    <details class="group px-5 py-4">
                      <summary class="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-semibold text-slate-900 dark:text-white select-none marker:hidden">
                        <span>{{ item.question }}</span>
                        <fast-icon
                          [icon]="chevronDownIcon"
                          className="w-4 h-4 shrink-0 text-slate-400 transition-transform duration-200 group-open:rotate-180"
                        />
                      </summary>
                      <p class="mt-3 mb-0 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                        {{ item.answer }}
                      </p>
                    </details>
                  }
                </div>
              </section>
            }
            <!-- Mobile / Tablet Support CTA (visible below lg where desktop sidebar is hidden) -->
            <div class="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 p-5 lg:hidden">
              <h2 class="text-sm font-bold tracking-tight text-slate-900 dark:text-white m-0">
                {{ page.ctaTitle }}
              </h2>
              <p class="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400 m-0">
                {{ page.ctaSubtitle }}
              </p>
              <div class="mt-4 flex flex-wrap gap-2">
                <fast-button variant="primary" size="small" (clicked)="navigate('/contact')">
                  {{ page.contactCta }}
                </fast-button>
                <fast-button
                  variant="outline"
                  size="small"
                  [trailingIcon]="arrowRightIcon"
                  (clicked)="navigate('/features')"
                >
                  {{ page.featuresCta }}
                </fast-button>
              </div>
            </div>
          </div>
        </div>
      </section>
    </app-public-frame>
  `,
})
export class PublicFaqComponent implements OnInit {
  private readonly router = inject(Router);
  private readonly seo = inject(PublicSeoService);
  private readonly destroyRef = inject(DestroyRef);

  protected navigate(path: string): void {
    void this.router.navigate([path]);
  }

  protected readonly containerClass = PUBLIC_CONTAINER;
  protected readonly page = PUBLIC_CONTENT.faqPage;

  protected readonly arrowRightIcon = ArrowRight;
  protected readonly chevronDownIcon = ChevronDown;
  protected readonly helpIcon = HelpCircle;

  ngOnInit(): void {
    const mainEntity = this.page.categories.flatMap(category =>
      category.items.map(item => ({
        '@type': 'Question',
        name: item.question,
        acceptedAnswer: { '@type': 'Answer', text: item.answer },
      }))
    );

    this.seo.apply(
      {
        title: this.page.metaTitle,
        description: this.page.metaDescription,
        jsonLdId: 'faq',
        jsonLd: {
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity,
        },
      },
      this.destroyRef
    );
  }
}
