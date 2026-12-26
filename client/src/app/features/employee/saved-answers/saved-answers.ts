import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  ViewChild,
  inject,
  signal,
} from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  FastAlertComponent,
  FastButtonComponent,
  FastEmptyStateComponent,
  FastIconComponent,
  FastMenuComponent,
  FastMenuItemComponent,
  FastResultComponent,
  FastSkeletonCardComponent,
  FastTooltipComponent,
  FastUiToastService,
} from '@primecoderin/fast-ui-angular';
import {
  ArrowRight,
  Bookmark,
  ChevronDown,
  ChevronUp,
  FileText,
  Sparkles,
} from 'lucide';
import { SavedAnswerService, SavedAnswerDto, ExportFormat } from '@core/services/saved-answer.service';
import { MarkdownSanitizerService } from '@core/services/markdown-sanitizer.service';
import { ChunkPreviewDrawerComponent } from '@shared/components/chunk-preview-drawer/chunk-preview-drawer.component';
import { ApiMessages } from '@core/constants/api-messages';
import { formatRelevanceScore } from '@core/utils/format.utils';

interface ExportOption {
  format: ExportFormat;
  label: string;
  shortcut: string;
}

/**
 * Displays, expands, removes, and exports bookmarked answers.
 */
@Component({
  selector: 'app-saved-answers',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    DatePipe,
    RouterModule,
    FastAlertComponent,
    FastButtonComponent,
    FastEmptyStateComponent,
    FastIconComponent,
    FastMenuComponent,
    FastMenuItemComponent,
    FastResultComponent,
    FastSkeletonCardComponent,
    FastTooltipComponent,
    ChunkPreviewDrawerComponent,
  ],
  templateUrl: './saved-answers.html',
})
export class SavedAnswers implements OnInit {
  private readonly savedAnswerService = inject(SavedAnswerService);
  private readonly toastService = inject(FastUiToastService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);
  public readonly sanitizer = inject(MarkdownSanitizerService);

  protected readonly bookmarkIcon = Bookmark;
  protected readonly fileTextIcon = FileText;
  protected readonly sparklesIcon = Sparkles;
  protected readonly arrowRightIcon = ArrowRight;
  protected readonly chevronDownIcon = ChevronDown;
  protected readonly chevronUpIcon = ChevronUp;
  protected readonly formatRelevanceScore = formatRelevanceScore;

  @ViewChild('chunkDrawer') private chunkDrawer?: ChunkPreviewDrawerComponent;

  savedAnswers = signal<SavedAnswerDto[]>([]);
  expandedIds = signal<Set<string>>(new Set());
  isLoading = signal(false);
  isLoadingMore = signal(false);
  error = signal('');
  exportingId = signal<string | null>(null);
  exportError = signal<string | null>(null);
  readonly exportErrorMessage = ApiMessages.ExportFailed.detail;
  private exportErrorTimer: ReturnType<typeof setTimeout> | null = null;

  private readonly limit = 20;
  private offset = 0;
  hasMore = signal(false);

  readonly exportOptions: readonly ExportOption[] = [
    { format: 'Markdown', label: 'Markdown', shortcut: '.md' },
    { format: 'Pdf', label: 'PDF', shortcut: '.pdf' },
    { format: 'Docx', label: 'Word', shortcut: '.docx' },
  ];

  constructor() {
    this.destroyRef.onDestroy(() => {
      if (this.exportErrorTimer) clearTimeout(this.exportErrorTimer);
    });
  }

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.isLoading.set(true);
    this.error.set('');
    this.offset = 0;

    this.savedAnswerService
      .getSavedAnswers(this.limit, this.offset)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: items => {
          this.savedAnswers.set(items);
          this.offset = items.length;
          this.hasMore.set(items.length === this.limit);
          this.isLoading.set(false);
        },
        error: () => {
          this.error.set(ApiMessages.SavedAnswersLoadFailed.detail);
          this.isLoading.set(false);
        },
      });
  }

  loadMore(): void {
    if (this.isLoadingMore()) return;
    this.isLoadingMore.set(true);

    this.savedAnswerService
      .getSavedAnswers(this.limit, this.offset)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: items => {
          this.savedAnswers.update(curr => [...curr, ...items]);
          this.offset += items.length;
          this.hasMore.set(items.length === this.limit);
          this.isLoadingMore.set(false);
        },
        error: () => {
          this.isLoadingMore.set(false);
          this.toastService.error(ApiMessages.SavedAnswersLoadFailed.detail);
        },
      });
  }

  goToConversations(): void {
    void this.router.navigate(['../conversations'], { relativeTo: this.route });
  }

  isExpanded(id: string): boolean {
    return this.expandedIds().has(id);
  }

  toggleExpand(id: string): void {
    this.expandedIds.update(set => {
      const next = new Set(set);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  unsave(answer: SavedAnswerDto): void {
    const previousList = this.savedAnswers();
    const index = previousList.findIndex(a => a.id === answer.id);

    this.savedAnswers.update(list => list.filter(a => a.id !== answer.id));
    this.offset = Math.max(0, this.offset - 1);

    this.savedAnswerService
      .unsaveAnswer(answer.messageId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        error: () => {
          this.savedAnswers.update(list => {
            const copy = [...list];
            const insertIndex = index >= 0 && index <= copy.length ? index : 0;
            copy.splice(insertIndex, 0, answer);
            return copy;
          });
          this.offset += 1;
          this.toastService.error(ApiMessages.SavedAnswerRemoveFailed.detail);
        },
      });
  }

  exportAnswer(answer: SavedAnswerDto, format: ExportFormat): void {
    if (this.exportingId()) return;

    this.exportingId.set(answer.id);
    this.exportError.set(null);

    this.savedAnswerService
      .exportAnswer(answer.id, format)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => this.exportingId.set(null),
        error: () => {
          this.exportingId.set(null);
          this.exportError.set(answer.id);
          if (this.exportErrorTimer) clearTimeout(this.exportErrorTimer);
          this.exportErrorTimer = setTimeout(() => this.exportError.set(null), 4000);
        },
      });
  }

  hasOutdatedCitations(answer: SavedAnswerDto): boolean {
    return answer.citations.some(c => c.isOutdated);
  }

  openPreview(chunkId: string): void {
    this.chunkDrawer?.open(chunkId);
  }
}
