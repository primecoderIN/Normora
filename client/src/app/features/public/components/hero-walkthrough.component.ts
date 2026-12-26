import { isPlatformBrowser } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  PLATFORM_ID,
  computed,
  inject,
  signal,
} from '@angular/core';
import { FastButtonComponent, FastIconComponent } from '@primecoderin/fast-ui-angular';
import {
  Bookmark,
  Building2,
  FileText,
  Home,
  MessageSquare,
  Pause,
  Play,
  RotateCcw,
  Search,
  Shield,
  Sparkles,
  User,
  Users,
} from 'lucide';
import { BrandMarkComponent } from '@shared/components/brand-mark/brand-mark.component';
import { PUBLIC_CONTENT, WalkthroughScene } from '../data/public-content';
import { HeroWalkthroughScenesComponent } from './hero-walkthrough-scenes.component';

const SCENE_MS = 5200;
const TICK_MS = 50;

/**
 * Interactive 5-chapter product walkthrough frame mirroring Normora's workspace shell
 * and orchestrating chapter playback (scene views delegated to HeroWalkthroughScenesComponent).
 */
@Component({
  selector: 'app-hero-walkthrough',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FastButtonComponent, FastIconComponent, BrandMarkComponent, HeroWalkthroughScenesComponent],
  template: `
    <div class="w-full min-w-0 overflow-hidden rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 text-left shadow-xl shadow-slate-200/60 dark:shadow-black/40">
      <!-- Browser Frame Bar -->
      <div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 dark:border-slate-800 bg-slate-100/80 dark:bg-slate-950 px-3 py-2 sm:px-4">
        <div class="flex min-w-0 items-center gap-2">
          <div class="flex shrink-0 items-center gap-1.5" aria-hidden="true">
            <span class="size-2.5 rounded-full bg-rose-400/80"></span>
            <span class="size-2.5 rounded-full bg-amber-400/80"></span>
            <span class="size-2.5 rounded-full bg-emerald-400/80"></span>
          </div>
          <span class="ml-1 truncate font-mono text-[10px] text-slate-500 dark:text-slate-400">
            {{ currentUrl() }}
          </span>
        </div>
        <span class="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-primary-500/10 px-2.5 py-0.5 text-[10px] font-semibold text-primary-700 dark:text-primary-300">
          <span
            class="size-1.5 rounded-full bg-primary-500"
            [class.animate-pulse]="playing()"
            aria-hidden="true"
          ></span>
          <span>{{ walkthrough.liveBadge }}</span>
        </span>
      </div>

      <!-- Authentic Normora App Shell Preview (non-landmark containers to keep page landmarks clean) -->
      <div class="flex min-h-82 bg-slate-50 dark:bg-slate-950" aria-hidden="true">
        <div class="hidden w-38 flex-none flex-col border-r border-white/10 bg-slate-950 p-2.5 text-white sm:flex">
          <div class="flex items-center gap-2 px-1 py-1">
            <app-brand-mark sizeClass="size-6" />
            <div class="min-w-0">
              <div class="truncate text-[11px] font-extrabold leading-tight text-white">Normora</div>
              <div class="truncate text-[9px] text-slate-400">{{ activeScene().sidebarRole }}</div>
            </div>
          </div>

          <div class="my-2.5 flex items-center gap-2 rounded-lg border border-white/10 bg-white/5 p-1.5">
            <div class="flex size-6 shrink-0 items-center justify-center rounded-md border border-primary-500/30 bg-primary-500/20 text-primary-400">
              <fast-icon [icon]="buildingIcon" className="w-3 h-3" />
            </div>
            <div class="min-w-0 flex-1">
              <div class="truncate text-[10px] font-semibold text-white">Acme Corp</div>
              <div class="truncate text-[9px] text-slate-400">{{ activeScene().workspaceRole }}</div>
            </div>
          </div>

          <div class="flex-1 space-y-0.5">
            @for (item of visibleSidebarItems(); track item.key) {
              <div
                class="flex items-center gap-2 rounded-md border-l-2 px-2 py-1.5 text-[10px] transition-colors"
                [class.border-l-primary-500]="activeScene().sidebarActive === item.key"
                [class.bg-primary-500/15]="activeScene().sidebarActive === item.key"
                [class.font-semibold]="activeScene().sidebarActive === item.key"
                [class.text-white]="activeScene().sidebarActive === item.key"
                [class.border-l-transparent]="activeScene().sidebarActive !== item.key"
                [class.text-slate-400]="activeScene().sidebarActive !== item.key"
              >
                <fast-icon [icon]="item.icon" className="w-3 h-3 shrink-0" />
                <span class="truncate">{{ item.label }}</span>
              </div>
            }
          </div>

          <div class="mt-2 flex items-center gap-2 border-t border-white/10 pt-2 px-1">
            <span class="flex size-5 shrink-0 items-center justify-center rounded-md bg-primary-600 text-[9px] font-bold text-white">
              {{ activeScene().workspaceRole === 'Admin' ? 'PN' : 'AK' }}
            </span>
            <div class="min-w-0">
              <div class="truncate text-[9px] font-semibold text-white">
                {{ activeScene().workspaceRole === 'Admin' ? 'Priya Nair' : 'Aarav Kumar' }}
              </div>
              <div class="truncate text-[8px] text-slate-400">{{ activeScene().workspaceRole }}</div>
            </div>
          </div>
        </div>

        <div class="flex min-w-0 flex-1 flex-col">
          <div class="flex items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2">
            <div class="flex min-w-0 items-center gap-1.5 text-[10px] text-slate-500 dark:text-slate-400">
              <fast-icon [icon]="buildingIcon" className="w-3 h-3 shrink-0 text-slate-400" />
              <span class="truncate font-bold text-slate-800 dark:text-slate-200">Acme Corp</span>
              <span>/</span>
              <span class="truncate font-semibold text-primary-600 dark:text-primary-400">{{ activeScene().portalLabel }}</span>
            </div>

            <div class="flex shrink-0 items-center gap-1.5">
              <span class="hidden items-center gap-1 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-100/80 dark:bg-slate-800 px-1.5 py-0.5 text-[9px] text-slate-500 dark:text-slate-300 md:inline-flex">
                <fast-icon [icon]="searchIcon" className="w-2.5 h-2.5" />
                <span>Ctrl+K</span>
              </span>
              <span class="inline-flex items-center gap-1 rounded-md bg-linear-to-r from-primary-600 via-indigo-600 to-purple-600 px-2 py-0.5 text-[9px] font-semibold text-white shadow-xs">
                <fast-icon [icon]="sparklesIcon" className="w-2.5 h-2.5" />
                <span>Ask Copilot</span>
              </span>
            </div>
          </div>

          <div class="flex flex-1 flex-col justify-between p-3 sm:p-3.5">
            <app-hero-walkthrough-scenes
              [scene]="activeScene()"
              [phase]="phase()"
              [localProgress]="localProgress()"
              [playing]="playing()"
            />
          </div>
        </div>
      </div>

      <!-- Player Footer Controls & Chapter Scrubber -->
      <div class="border-t border-slate-200/80 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/70 px-3 py-2.5 sm:px-4">
        <div class="mb-2 flex flex-wrap items-center justify-between gap-2">
          <p class="min-w-0 flex-1 truncate text-xs font-medium text-slate-800 dark:text-slate-200 m-0">
            {{ activeScene().actionCaption }}
          </p>
          <div class="flex shrink-0 items-center gap-1.5">
            <fast-button
              variant="outline"
              size="small"
              [iconOnly]="true"
              [icon]="playing() ? pauseIcon : playIcon"
              [ariaLabel]="playing() ? walkthrough.pauseLabel : walkthrough.playLabel"
              (clicked)="togglePlay()"
            />
            <fast-button
              variant="icon"
              size="small"
              [iconOnly]="true"
              [icon]="restartIcon"
              [ariaLabel]="walkthrough.restartLabel"
              (clicked)="restart()"
            />
            <span class="ms-1 font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
              {{ elapsedFormatted() }} / {{ totalFormatted }}
            </span>
          </div>
        </div>

        <div class="mb-2.5 h-1 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
          <progress class="sr-only" [value]="overallPercent()" max="100" [attr.aria-label]="walkthrough.seekLabel"></progress>
          <div
            aria-hidden="true"
            class="h-full rounded-full bg-primary-600 transition-all duration-100"
            [style.width.%]="overallPercent()"
          ></div>
        </div>

        <div class="grid grid-cols-2 gap-1.5 sm:grid-cols-3 md:grid-cols-5">
          @for (item of walkthrough.scenes; track item.id; let idx = $index) {
            <button
              type="button"
              [attr.aria-pressed]="idx === sceneIndex()"
              (click)="selectChapter(idx)"
              class="overflow-hidden rounded-xl border px-2.5 py-1.5 text-left text-[11px] transition-colors cursor-pointer"
              [class.col-span-2]="idx === sceneCount - 1"
              [class.sm:col-span-1]="idx === sceneCount - 1"
              [class.border-primary-500/45]="idx === sceneIndex()"
              [class.bg-white]="idx === sceneIndex()"
              [class.dark:bg-slate-900]="idx === sceneIndex()"
              [class.font-semibold]="idx === sceneIndex()"
              [class.text-primary-600]="idx === sceneIndex()"
              [class.dark:text-primary-400]="idx === sceneIndex()"
              [class.shadow-2xs]="idx === sceneIndex()"
              [class.border-transparent]="idx !== sceneIndex()"
              [class.bg-white/60]="idx !== sceneIndex()"
              [class.dark:bg-slate-900/40]="idx !== sceneIndex()"
              [class.text-slate-500]="idx !== sceneIndex()"
              [class.dark:text-slate-400]="idx !== sceneIndex()"
              [class.hover:border-slate-200]="idx !== sceneIndex()"
              [class.dark:hover:border-slate-700]="idx !== sceneIndex()"
            >
              <span class="block truncate">0{{ idx + 1 }} · {{ item.chapterLabel }}</span>
              <span class="mt-1.5 block h-1 w-full overflow-hidden rounded-full bg-slate-200/80 dark:bg-slate-800">
                <span
                  class="block h-full bg-primary-600 transition-all duration-100"
                  [style.width.%]="chapterFill(idx)"
                ></span>
              </span>
            </button>
          }
        </div>
      </div>
    </div>
  `,
})
export class HeroWalkthroughComponent implements OnInit {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly walkthrough = PUBLIC_CONTENT.landing.walkthrough;
  protected readonly sceneCount = this.walkthrough.scenes.length;
  private readonly totalMs = SCENE_MS * this.sceneCount;
  protected readonly totalFormatted = this.formatSeconds(this.totalMs);

  protected readonly buildingIcon = Building2;
  protected readonly pauseIcon = Pause;
  protected readonly playIcon = Play;
  protected readonly restartIcon = RotateCcw;
  protected readonly searchIcon = Search;
  protected readonly sparklesIcon = Sparkles;

  protected readonly employerNavItems = [
    { key: 'overview', label: 'Overview', icon: Home },
    { key: 'documents', label: 'Documents', icon: FileText },
    { key: 'groups', label: 'User Groups', icon: Users },
    { key: 'audit', label: 'Audit Logs', icon: Shield },
  ] as const;

  protected readonly employeeNavItems = [
    { key: 'copilot', label: 'Copilot', icon: MessageSquare },
    { key: 'saved', label: 'Saved Answers', icon: Bookmark },
    { key: 'profile', label: 'My Profile', icon: User },
  ] as const;

  // Deterministic initial frame (Scene 0, Phase 2: Ready) matches SSR and initial client hydration cleanly
  readonly elapsedMs = signal(3800);
  readonly playing = signal(false);

  private timerId: ReturnType<typeof setInterval> | null = null;

  readonly sceneIndex = computed(() =>
    Math.min(this.sceneCount - 1, Math.floor(this.elapsedMs() / SCENE_MS))
  );

  readonly localProgress = computed(() => (this.elapsedMs() % SCENE_MS) / SCENE_MS);

  readonly phase = computed<0 | 1 | 2>(() => {
    const p = this.localProgress();
    return p < 0.28 ? 0 : p < 0.64 ? 1 : 2;
  });

  readonly activeScene = computed<WalkthroughScene>(
    () => this.walkthrough.scenes[this.sceneIndex()] ?? this.walkthrough.scenes[0]
  );

  readonly visibleSidebarItems = computed(() =>
    this.activeScene().workspaceRole === 'Admin' ? this.employerNavItems : this.employeeNavItems
  );

  readonly currentUrl = computed(() => {
    const base = this.walkthrough.windowTitle;
    switch (this.activeScene().id) {
      case 'upload': return `${base}/employer/documents`;
      case 'rbac': return `${base}/employer/settings/user-groups`;
      case 'rag': return `${base}/employee/conversations`;
      case 'copilot': return `${base}/employee/conversations (Ctrl+J)`;
      case 'versions': return `${base}/employer/settings/audit-logs`;
    }
  });

  readonly overallPercent = computed(() => Math.round((this.elapsedMs() / this.totalMs) * 100));
  readonly elapsedFormatted = computed(() => this.formatSeconds(this.elapsedMs()));

  ngOnInit(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    const prefersReducedMotion =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) {
      return;
    }

    this.playing.set(true);
    this.startTimer();
    this.destroyRef.onDestroy(() => this.stopTimer());
  }

  togglePlay(): void {
    const next = !this.playing();
    this.playing.set(next);
    if (next) {
      this.startTimer();
    } else {
      this.stopTimer();
    }
  }

  restart(): void {
    this.elapsedMs.set(0);
    this.playing.set(true);
    this.startTimer();
  }

  selectChapter(index: number): void {
    this.elapsedMs.set(index * SCENE_MS + 100);
    this.playing.set(true);
    this.startTimer();
  }

  chapterFill(idx: number): number {
    const current = this.sceneIndex();
    if (idx < current) return 100;
    if (idx === current) return Math.round(this.localProgress() * 100);
    return 0;
  }

  private startTimer(): void {
    if (!isPlatformBrowser(this.platformId) || this.timerId !== null) return;
    this.timerId = setInterval(() => {
      if (!this.playing()) return;
      this.elapsedMs.update(prev => (prev + TICK_MS) % this.totalMs);
    }, TICK_MS);
  }

  private stopTimer(): void {
    if (this.timerId !== null) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  private formatSeconds(ms: number): string {
    const sec = Math.floor(ms / 1000);
    return `0:${String(sec).padStart(2, '0')}`;
  }
}
