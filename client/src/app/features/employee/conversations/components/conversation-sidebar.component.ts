import { Component, EventEmitter, Input, Output, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  FastAlertComponent,
  FastButtonComponent,
  FastContextMenuComponent,
  FastEmptyStateComponent,
  FastMenuItemComponent,
  FastMenuSeparatorComponent,
  FastPopconfirmComponent,
  FastSearchInputComponent,
  FastSkeletonItemComponent,
  FastSpinnerComponent,
  FastTooltipComponent,
} from '@primecoderin/fast-ui-angular';
import { ScrollingModule } from '@angular/cdk/scrolling';
import { MessageSquare, SquarePen, Trash2 } from 'lucide';
import { ConfirmDialogComponent } from '@shared/components/confirm-dialog/confirm-dialog.component';
import { ConversationDto } from '@core/services/conversation.service';

@Component({
  selector: 'app-conversation-sidebar',
  standalone: true,
  imports: [
    CommonModule,
    FastAlertComponent,
    FastButtonComponent,
    FastContextMenuComponent,
    FastEmptyStateComponent,
    FastMenuItemComponent,
    FastMenuSeparatorComponent,
    FastPopconfirmComponent,
    FastSearchInputComponent,
    FastSkeletonItemComponent,
    FastSpinnerComponent,
    FastTooltipComponent,
    ScrollingModule,
    ConfirmDialogComponent,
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
        @if (isLoading && conversations.length === 0) {
          <div class="flex flex-col gap-2 p-2">
            @for (n of [1,2,3,4,5]; track n) {
              <div class="flex flex-col gap-2 p-3 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-xl">
                <fast-skeleton-item width="75%" height="0.75rem" />
                <fast-skeleton-item width="33%" height="0.5rem" />
              </div>
            }
          </div>
        } @else if (error && conversations.length === 0) {
          <div class="p-3">
            <fast-alert tone="error" [description]="error" />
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
          <cdk-virtual-scroll-viewport itemSize="64" class="w-full h-full custom-scrollbar" (scrolledIndexChange)="onScrolledIndexChange($event)">
            <fast-context-menu
              *cdkVirtualFor="let conv of filteredConversations(); trackBy: trackById"
              ariaLabel="Conversation thread actions"
              className="block w-full mb-1"
            >
              <div
                role="button"
                tabindex="0"
                class="group relative flex items-center w-full border border-transparent rounded-xl cursor-pointer gap-2.5 px-3 py-2.5 text-left transition-all hover:bg-slate-100 dark:hover:bg-slate-800 overflow-hidden"
                [class.bg-primary-50]="activeId === conv.id"
                [class.dark:bg-primary-950/40]="activeId === conv.id"
                [class.border-primary-100]="activeId === conv.id"
                [class.dark:border-primary-800/50]="activeId === conv.id"
                (click)="onSelect.emit(conv.id)"
                (keydown.enter)="onSelect.emit(conv.id)"
              >
                @if (activeId === conv.id) {
                  <div class="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-7 bg-primary-500 rounded-r-full"></div>
                }

                <div class="flex flex-col flex-1 min-w-0 gap-0.5 pl-1">
                  <span
                    class="text-xs font-semibold truncate transition-colors"
                    [class.text-primary-700]="activeId === conv.id"
                    [class.dark:text-primary-300]="activeId === conv.id"
                    [class.text-slate-800]="activeId !== conv.id"
                    [class.dark:text-slate-100]="activeId !== conv.id"
                  >
                    {{ conv.title || 'New conversation' }}
                  </span>
                  <span
                    class="text-[11px] font-medium"
                    [class.text-primary-500]="activeId === conv.id"
                    [class.text-slate-400]="activeId !== conv.id"
                  >
                    {{ getRelativeTime(conv.lastMessageAt) }}
                  </span>
                </div>

                <fast-popconfirm
                  title="Delete conversation?"
                  description="This conversation and all its messages will be deleted permanently."
                  confirmLabel="Delete"
                  cancelLabel="Cancel"
                  tone="danger"
                  placement="bottom-end"
                  [loading]="deletingId === conv.id"
                  (confirmed)="onDelete.emit(conv.id)"
                >
                  <span slot="trigger" (click)="$event.stopPropagation()" class="opacity-100 md:opacity-0 md:group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                    <fast-button
                      variant="icon"
                      size="small"
                      [icon]="trashIcon"
                      [isLoading]="deletingId === conv.id"
                      aria-label="Delete conversation"
                      className="hover:text-error-text!"
                    />
                  </span>
                </fast-popconfirm>
              </div>

              <div slot="menu" class="contents">
                <fast-menu-item [icon]="messageIcon" (selected)="onSelect.emit(conv.id)">
                  Open conversation
                </fast-menu-item>
                <fast-menu-separator />
                <fast-menu-item [icon]="trashIcon" tone="danger" (selected)="confirmDeleteFromMenu(conv.id)">
                  Delete conversation
                </fast-menu-item>
              </div>
            </fast-context-menu>

            @if (isLoading && conversations.length > 0) {
              <div class="flex justify-center p-3">
                <fast-spinner size="small" label="Loading more conversations" />
              </div>
            }
          </cdk-virtual-scroll-viewport>
        }
      </div>
    </aside>

    <app-confirm-dialog
      [visible]="showDeleteConfirm()"
      title="Delete Conversation"
      confirmLabel="Delete"
      (confirm)="onConfirmDelete()"
      (cancel)="showDeleteConfirm.set(false)"
    >
      Are you sure you want to delete this conversation? This action cannot be undone.
    </app-confirm-dialog>
  `
})
export class ConversationSidebarComponent {
  protected readonly squarePenIcon = SquarePen;
  protected readonly trashIcon = Trash2;
  protected readonly messageIcon = MessageSquare;

  @Input({ required: true }) conversations: ConversationDto[] = [];
  @Input({ required: true }) activeId: string | null = null;
  @Input({ required: true }) isLoading = false;
  @Input({ required: true }) error = '';
  @Input() deletingId: string | null = null;

  @Output() onSelect = new EventEmitter<string>();
  @Output() onNewConversation = new EventEmitter<void>();
  @Output() onDelete = new EventEmitter<string>();
  @Output() onLoadMore = new EventEmitter<void>();

  searchQuery = signal('');
  showDeleteConfirm = signal(false);
  private conversationToDelete: string | null = null;

  // Reactive computed thread filter matching case-insensitive title and AI rolling summaries
  filteredConversations = computed(() => {
    const query = this.searchQuery().toLowerCase().trim();
    if (!query) return this.conversations;
    return this.conversations.filter(c =>
      c.title.toLowerCase().includes(query) ||
      (c.summary && c.summary.toLowerCase().includes(query))
    );
  });

  clearSearch() {
    this.searchQuery.set('');
  }

  trackById(_index: number, item: ConversationDto) {
    return item.id;
  }

  // Virtual Scrolling Infinite Pagination:
  // Detects when the user scrolls within 10 items of the bottom of the list
  // and emits onLoadMore to fetch the next page window from the backend.
  onScrolledIndexChange(index: number) {
    if (this.conversations.length > 0 && index + 10 >= this.conversations.length) {
      this.onLoadMore.emit();
    }
  }

  confirmDeleteFromMenu(id: string) {
    this.conversationToDelete = id;
    this.showDeleteConfirm.set(true);
  }

  onConfirmDelete() {
    if (this.conversationToDelete) {
      this.onDelete.emit(this.conversationToDelete);
      this.conversationToDelete = null;
    }
    this.showDeleteConfirm.set(false);
  }

  // Formats UTC ISO timestamps into responsive relative strings ("Just now", "5m ago", "Yesterday")
  getRelativeTime(dateString: string): string {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffSec = Math.round(diffMs / 1000);
    const diffMin = Math.round(diffSec / 60);
    const diffHour = Math.round(diffMin / 60);
    const diffDay = Math.round(diffHour / 24);

    if (diffSec < 60) return 'Just now';
    if (diffMin < 60) return `${diffMin}m ago`;
    if (diffHour < 24) return `${diffHour}h ago`;
    if (diffDay === 1) return 'Yesterday';
    if (diffDay < 7) return `${diffDay}d ago`;

    // Fallback to absolute date
    return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  }
}
