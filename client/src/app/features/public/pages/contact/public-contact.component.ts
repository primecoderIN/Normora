import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, inject } from '@angular/core';
import { Router } from '@angular/router';
import { FastButtonComponent, FastIconComponent } from '@primecoderin/fast-ui-angular';
import { Building2, Mail, ShieldCheck } from 'lucide';
import { PUBLIC_CONTAINER, PUBLIC_CONTENT } from '../../data/public-content';
import { PublicSeoService } from '../../services/public-seo.service';
import { PublicFrameComponent } from '../../components/public-frame.component';

/**
 * Server-rendered Contact & Support page (`/contact`).
 * Provides dedicated contact cards for Technical Support, Security/Privacy, and Enterprise rollouts.
 */
@Component({
  selector: 'app-public-contact',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FastButtonComponent, FastIconComponent, PublicFrameComponent],
  template: `
    <app-public-frame currentPage="contact">
      <section class="border-b border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 py-10 sm:py-12">
        <div [class]="containerClass">
          <span class="inline-flex rounded-full border border-primary-500/25 bg-primary-500/10 px-3 py-1 text-xs font-semibold text-primary-700 dark:text-primary-300">
            {{ page.badge }}
          </span>
          <h1 class="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-4xl m-0">
            {{ page.title }}
          </h1>
          <p class="mt-3 max-w-3xl text-sm leading-relaxed text-slate-600 dark:text-slate-300 sm:text-base m-0">
            {{ page.intro }}
          </p>
        </div>
      </section>

      <section class="py-12">
        <div [class]="containerClass">
          <div class="grid gap-5 md:grid-cols-3">
            <!-- Technical Support -->
            <section class="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-xs">
              <div class="flex size-10 items-center justify-center rounded-xl bg-primary-500/10 text-primary-600 dark:text-primary-400">
                <fast-icon [icon]="mailIcon" className="w-5 h-5" />
              </div>
              <h2 class="mt-4 text-base font-bold text-slate-900 dark:text-white m-0">
                {{ page.supportHeading }}
              </h2>
              <p class="mt-2 text-xs sm:text-sm leading-relaxed text-slate-600 dark:text-slate-300 m-0">
                {{ page.supportBody }}
              </p>
              <p class="mt-4 mb-0 text-sm font-semibold">
                <a
                  [href]="'mailto:' + page.supportEmail"
                  class="text-primary-600 dark:text-primary-400 hover:underline no-underline"
                >
                  {{ page.supportEmail }}
                </a>
              </p>
            </section>

            <!-- Security & Privacy -->
            <section class="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-xs">
              <div class="flex size-10 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                <fast-icon [icon]="shieldCheckIcon" className="w-5 h-5" />
              </div>
              <h2 class="mt-4 text-base font-bold text-slate-900 dark:text-white m-0">
                {{ page.privacyHeading }}
              </h2>
              <p class="mt-2 text-xs sm:text-sm leading-relaxed text-slate-600 dark:text-slate-300 m-0">
                {{ page.privacyBody }}
              </p>
              <p class="mt-4 mb-0 text-sm font-semibold">
                <a
                  [href]="'mailto:' + page.privacyEmail"
                  class="text-primary-600 dark:text-primary-400 hover:underline no-underline"
                >
                  {{ page.privacyEmail }}
                </a>
              </p>
            </section>

            <!-- Enterprise & Custom Quotas -->
            <section class="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-xs">
              <div class="flex size-10 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
                <fast-icon [icon]="buildingIcon" className="w-5 h-5" />
              </div>
              <h2 class="mt-4 text-base font-bold text-slate-900 dark:text-white m-0">
                {{ page.enterpriseHeading }}
              </h2>
              <p class="mt-2 text-xs sm:text-sm leading-relaxed text-slate-600 dark:text-slate-300 m-0">
                {{ page.enterpriseBody }}
              </p>
              <p class="mt-4 mb-0 text-sm font-semibold">
                <a
                  [href]="'mailto:' + page.enterpriseEmail"
                  class="text-primary-600 dark:text-primary-400 hover:underline no-underline"
                >
                  {{ page.enterpriseEmail }}
                </a>
              </p>
            </section>
          </div>

          <!-- Response SLA & Helpful Links -->
          <div class="mt-8 flex flex-col items-start justify-between gap-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 p-5 sm:flex-row sm:items-center sm:p-6">
            <p class="text-xs leading-relaxed text-slate-600 dark:text-slate-300 m-0">
              {{ page.responseNote }}
            </p>
            <div class="flex shrink-0 flex-wrap gap-2">
              <fast-button variant="outline" size="small" (clicked)="navigate('/faq')">FAQ</fast-button>
              <fast-button variant="outline" size="small" (clicked)="navigate('/how-it-works')">How It Works</fast-button>
            </div>
          </div>
        </div>
      </section>
    </app-public-frame>
  `,
})
export class PublicContactComponent implements OnInit {
  private readonly router = inject(Router);
  private readonly seo = inject(PublicSeoService);
  private readonly destroyRef = inject(DestroyRef);

  protected navigate(path: string): void {
    void this.router.navigate([path]);
  }

  protected readonly containerClass = PUBLIC_CONTAINER;
  protected readonly page = PUBLIC_CONTENT.contactPage;

  protected readonly mailIcon = Mail;
  protected readonly shieldCheckIcon = ShieldCheck;
  protected readonly buildingIcon = Building2;

  ngOnInit(): void {
    this.seo.apply(
      {
        title: this.page.metaTitle,
        description: this.page.metaDescription,
      },
      this.destroyRef
    );
  }
}
