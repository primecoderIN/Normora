import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  FastAlertComponent,
  FastButtonComponent,
  FastEmptyStateComponent,
  FastPopconfirmComponent,
  FastSearchInputComponent,
  FastSkeletonItemComponent,
  FastSpinnerComponent,
  FastTooltipComponent,
} from '@primecoderin/fast-ui-angular';
import { ScrollingModule } from '@angular/cdk/scrolling';
import { FastHighlightDirective } from '@primecoderin/fast-ui-angular/directives';
import { SquarePen, Trash2 } from 'lucide';
import { ConversationDto } from '@core/services/conversation.service';

@Component({
  selector: 'app-conversation-sidebar',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    FastAlertComponent,
    FastButtonComponent,
    FastEmptyStateComponent,
    FastHighlightDirective,
    FastPopconfirmComponent,
    FastSearchInputComponent,
    FastSkeletonItemComponent,
    FastSpinnerComponent,
    FastTooltipComponent,
    ScrollingModule,
  ],
  template: `
    <aside class="flex flex-col flex-none w-72 md:w-full h-full bg-slate-50 dark:bg-slate-950 border-r border-slate-200 dark:border-slate-700 overflow-hidden shadow-[inset_-1px_0_0_rgba(0,0,0,0.02)]">
      <!-- Header -->
      <div class="flex flex-col p-3.5 pb-3 border-b border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 flex-none gap-2.5 z-10 shadow-xs relative">
        <div class="flex items-center justify-between gap-2">
          <div>
            <p class="text-[0.65rem] font-black tracking-[0.15em] text-primary-500 uppercase m-0 mb-0.5">Knowledge Assistant</p>
            <h1 class="text-lg font-extrabold text-slate-900 dark:text-white m-0 tracking-tight">Conversations</h1>
          </div>
          <fast-tooltip content="New conversation" placement="bottom">
            <fast-button
              variant="primary"
              size="small"
              [iconOnly]="true"
              [icon]="squarePenIcon"
              aria-label="Start new conversation"
              (clicked)="onNewConversation.emit()"
            />
          </fast-tooltip>
        </div>

        <!-- Search Bar -->
        <fast-search-input
          [value]="searchQuery()"
          (valueChange)="searchQuery.set($event)"
          size="small"
          placeholder="Search history..."
          aria-label="Search conversation history"
        />
      </div>

      <!-- List -->
      <div class="flex-1 overflow-hidden p-2 flex flex-col gap-1 relative bg-slate-50 dark:bg-slate-950">
        @if (isLoading() && conversations().length === 0) {
          <div class="flex flex-col gap-2 p-2">
            @for (n of [1,2,3,4,5]; track n) {
              <div class="flex flex-col gap-2 p-3 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-xl">
                <fast-skeleton-item width="75%" height="0.75rem" />
                <fast-skeleton-item width="33%" height="0.5rem" />
              </div>
            }
          </div>
        } @else if (error() && conversations().length === 0) {
          <div class="p-3">
            <fast-alert tone="error" [description]="error()" />
          </div>
        } @else if (filteredConversations().length === 0) {
          <div class="p-3 my-auto">
            <fast-empty-state
              [title]="searchQuery() ? 'No matching conversations' : 'No history yet'"
              [description]="searchQuery() ? 'Try another search keyword.' : 'Start a new conversation to ask questions.'"
              icon="messages"
              variant="inline"
              [compact]="true"
            />
          </div>
        } @else {
          <cdk-virtual-scroll-viewport
            itemSize="64"
            class="w-full h-full custom-scrollbar"
            (scrolledIndexChange)="onScrolledIndexChange($event)"
          >
            <div
              *cdkVirtualFor="let conv of filteredConversations(); trackBy: trackById"
              class="pb-1"
            >
              <div
                role="button"
                tabindex="0"
                class="group relative flex items-center w-full border border-transparent rounded-xl cursor-pointer gap-2.5 px-3 py-2.5 text-left transition-all hover:bg-slate-100 dark:hover:bg-slate-800 overflow-hidden focus:outline-none focus:ring-2 focus:ring-primary-500/40"
                [class.bg-primary-50]="activeId() === conv.id"
                [class.dark:bg-primary-950/40]="activeId() === conv.id"
                [class.border-primary-100]="activeId() === conv.id"
                [class.dark:border-primary-800/50]="activeId() === conv.id"
                (click)="onSelect.emit(conv.id)"
                (keydown.enter)="onSelect.emit(conv.id)"
                (keydown.space)="$event.preventDefault(); onSelect.emit(conv.id)"
              >
                @if (activeId() === conv.id) {
                  <div class="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-7 bg-primary-500 rounded-r-full"></div>
                }

                <div class="flex flex-col flex-1 min-w-0 gap-0.5 pl-1">
                  <span
                    class="text-xs font-semibold truncate transition-colors"
                    [class.text-primary-700]="activeId() === conv.id"
                    [class.dark:text-primary-300]="activeId() === conv.id"
                    [class.text-slate-800]="activeId() !== conv.id"
                    [class.dark:text-slate-100]="activeId() !== conv.id"
                    [fastHighlight]="searchQuery()"
                    [fastHighlightText]="conv.title || 'New conversation'"
                  ></span>
                  <span
                    class="text-[11px] font-medium"
                    [class.text-primary-500]="activeId() === conv.id"
                    [class.text-slate-400]="activeId() !== conv.id"
                  >
                    {{ getRelativeTime(conv.lastMessageAt) }}
                  </span>
                </div>

                <!-- Stop propagation OUTSIDE fast-popconfirm so the trigger click still toggles the popover -->
                <span
                  class="shrink-0 opacity-100 md:opacity-0 md:group-hover:opacity-100 focus-within:opacity-100 transition-opacity"
                  (click)="$event.stopPropagation()"
                  (keydown)="$event.stopPropagation()"
                >
                  <fast-popconfirm
                    title="Delete conversation?"
                    description="This conversation and all its messages will be deleted permanently."
                    confirmLabel="Delete"
                    cancelLabel="Cancel"
                    tone="danger"
                    placement="bottom-end"
                    [loading]="deletingId() === conv.id"
                    (confirmed)="onDelete.emit(conv.id)"
                  >
                    <span slot="trigger">
                      <fast-button
                        variant="icon"
                        size="small"
                        [icon]="trashIcon"
                        [loading]="deletingId() === conv.id"
                        aria-label="Delete conversation"
                        className="hover:text-error-text!"
                      />
                    </span>
                  </fast-popconfirm>
                </span>
              </div>
            </div>

            @if (isLoading() && conversations().length > 0) {
              <div class="flex justify-center p-3">
                <fast-spinner size="small" label="Loading more conversations" />
              </div>
            }
          </cdk-virtual-scroll-viewport>
        }
      </div>
    </aside>
  `
})
export class ConversationSidebarComponent {
  protected readonly squarePenIcon = SquarePen;
  protected readonly trashIcon = Trash2;

  conversations = input<ConversationDto[]>([]);
  activeId = input<string | null>(null);
  isLoading = input<boolean>(false);
  error = input<string>('');
  deletingId = input<string | null>(null);

  onSelect = output<string>();
  onNewConversation = output<void>();
  onDelete = output<string>();
  onLoadMore = output<void>();

  searchQuery = signal('');

  readonly filteredConversations = computed(() => {
    const query = this.searchQuery().toLowerCase().trim();
    const list = this.conversations();
    if (!query) return list;
    return list.filter(
      c =>
        c.title.toLowerCase().includes(query) ||
        (c.summary && c.summary.toLowerCase().includes(query))
    );
  });

  trackById(_index: number, item: ConversationDto): string {
    return item.id;
  }

  onScrolledIndexChange(index: number): void {
    const total = this.conversations().length;
    if (total > 0 && index + 10 >= total) {
      this.onLoadMore.emit();
    }
  }

  getRelativeTime(dateString: string): string {
    const date = new Date(dateString);
    const diffMs = Date.now() - date.getTime();
    const diffSec = Math.round(diffMs / 1000);
    const diffMin = Math.round(diffSec / 60);
    const diffHour = Math.round(diffMin / 60);
    const diffDay = Math.round(diffHour / 24);

    if (diffSec < 60) return 'Just now';
    if (diffMin < 60) return `${diffMin}m ago`;
    if (diffHour < 24) return `${diffHour}h ago`;
    if (diffDay === 1) return 'Yesterday';
    if (diffDay < 7) return `${diffDay}d ago`;

    return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  }
}
