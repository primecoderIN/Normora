import { ChangeDetectionStrategy, Component, DestroyRef, computed, effect, inject, input } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { FastButtonComponent } from '@primecoderin/fast-ui-angular';
import { LegalDocument, PUBLIC_CONTAINER, PUBLIC_CONTENT } from '../../data/public-content';
import { PublicSeoService } from '../../services/public-seo.service';
import { PublicFrameComponent } from '../../components/public-frame.component';

/**
 * Server-rendered two-column Legal page serving both Privacy Policy (`/privacy-policy`)
 * and Terms of Service (`/terms-of-service`) with a sticky left section index.
 */
@Component({
  selector: 'app-public-legal',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, FastButtonComponent, PublicFrameComponent],
  template: `
    <app-public-frame [currentPage]="kind()">
      <!-- Header Band -->
      <section class="border-b border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 py-10 sm:py-12">
        <div [class]="containerClass">
          <p class="text-xs font-semibold text-primary-600 dark:text-primary-400 m-0">
            {{ doc().updated }}
          </p>
          <h1 class="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-4xl m-0">
            {{ doc().title }}
          </h1>
          <p class="mt-3 max-w-4xl text-sm leading-relaxed text-slate-600 dark:text-slate-300 sm:text-base m-0">
            {{ doc().intro }}
          </p>
        </div>
      </section>

      <!-- Two-Column Sticky TOC + Policy Cards -->
      <section class="py-12">
        <div [class]="containerClass + ' grid gap-10 lg:grid-cols-12'">
          <aside class="hidden lg:col-span-4 lg:block">
            <div class="sticky top-22 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs">
              <ul class="space-y-1.5 text-sm list-none p-0 m-0">
                @for (section of doc().sections; track section.heading; let idx = $index) {
                  <li>
                    <a
                      [routerLink]="[]"
                      [fragment]="'section-' + (idx + 1)"
                      class="block rounded-lg px-3 py-1.5 text-xs sm:text-sm text-slate-600 dark:text-slate-300 transition-colors hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-primary-600 dark:hover:text-primary-400 no-underline"
                    >
                      {{ section.heading }}
                    </a>
                  </li>
                }
              </ul>
              <div class="mt-5 flex flex-wrap gap-2 border-t border-slate-100 dark:border-slate-800 pt-4">
                <fast-button variant="outline" size="small" (clicked)="navigate('/faq')">FAQ</fast-button>
                <fast-button variant="outline" size="small" (clicked)="navigate('/contact')">Contact</fast-button>
              </div>
            </div>
          </aside>

          <div class="min-w-0 space-y-4 lg:col-span-8">
            @for (section of doc().sections; track section.heading; let idx = $index) {
              <section
                [id]="'section-' + (idx + 1)"
                class="scroll-mt-22 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs sm:p-6"
              >
                <h2 class="text-base font-bold tracking-tight text-slate-900 dark:text-white sm:text-lg m-0">
                  {{ section.heading }}
                </h2>
                <p class="mt-2 mb-0 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  {{ section.body }}
                </p>
              </section>
            }
            <div class="flex flex-wrap gap-2 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 p-4 lg:hidden">
              <fast-button variant="outline" size="small" (clicked)="navigate('/faq')">FAQ</fast-button>
              <fast-button variant="outline" size="small" (clicked)="navigate('/contact')">Contact</fast-button>
            </div>
          </div>
        </div>
      </section>
    </app-public-frame>
  `,
})
export class PublicLegalComponent {
  private readonly router = inject(Router);
  private readonly seo = inject(PublicSeoService);
  private readonly destroyRef = inject(DestroyRef);

  protected navigate(path: string): void {
    void this.router.navigate([path]);
  }

  protected readonly containerClass = PUBLIC_CONTAINER;

  kind = input<'privacy' | 'terms'>('privacy');

  readonly doc = computed<LegalDocument>(() =>
    this.kind() === 'privacy' ? PUBLIC_CONTENT.privacyPage : PUBLIC_CONTENT.termsPage
  );

  constructor() {
    effect(() => {
      const current = this.doc();
      this.seo.apply(
        {
          title: current.metaTitle,
          description: current.metaDescription,
        },
        this.destroyRef
      );
    });
  }
}
