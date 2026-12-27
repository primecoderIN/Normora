import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  FastButtonComponent,
  FastEmptyStateComponent,
  FastIconComponent,
  FastPopconfirmComponent,
  FastSearchInputComponent,
  FastSkeletonTextComponent,
} from '@primecoderin/fast-ui-angular';
import { FastHighlightDirective } from '@primecoderin/fast-ui-angular/directives';
import { Clock, MessageSquare } from 'lucide';
import { ConversationDto } from '@core/services/conversation.service';

@Component({
  selector: 'app-copilot-history',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    FastButtonComponent,
    FastEmptyStateComponent,
    FastHighlightDirective,
    FastIconComponent,
    FastPopconfirmComponent,
    FastSearchInputComponent,
    FastSkeletonTextComponent,
  ],
  template: `
    <div class="w-64 sm:w-72 shrink-0 border-r border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/80 flex flex-col h-full transition-all">
      <!-- History Header -->
      <div class="flex items-center justify-between p-3.5 border-b border-slate-200/80 dark:border-slate-800">
        <div class="flex items-center gap-2">
          <fast-icon [icon]="clockIcon" className="w-3.5 h-3.5 text-primary-600 dark:text-primary-400" />
          <span class="text-xs font-bold text-slate-800 dark:text-white">Past Threads</span>
        </div>
        <fast-button
          variant="primary"
          size="small"
          icon="add"
          (clicked)="onNewThread.emit()"
        >
          New
        </fast-button>
      </div>

      <!-- Search Threads -->
      <div class="p-2.5 border-b border-slate-200/60 dark:border-slate-800/80">
        <fast-search-input
          [value]="searchHistoryTerm()"
          (valueChange)="searchHistoryTerm.set($event)"
          placeholder="Search threads..."
          size="small"
          aria-label="Search threads"
        />
      </div>

      <!-- Threads List -->
      <div class="flex-1 overflow-y-auto p-2 space-y-1 custom-scrollbar">
        @if (isLoadingHistory() && conversations().length === 0) {
          <div class="p-2">
            <fast-skeleton-text [lines]="4" label="Loading threads..." />
          </div>
        } @else if (filteredConversations().length === 0) {
          <fast-empty-state
            title="No conversation threads"
            description="Start a new thread to ask Normora Copilot a question."
            [icon]="messageSquareIcon"
            variant="inline"
            [compact]="true"
          />
        } @else {
          @for (conv of filteredConversations(); track conv.id) {
            <div
              role="button"
              tabindex="0"
              (click)="onSelectThread.emit(conv.id)"
              (keydown.enter)="onSelectThread.emit(conv.id)"
              (keydown.space)="$event.preventDefault(); onSelectThread.emit(conv.id)"
              class="group flex items-center justify-between p-2.5 rounded-xl text-xs transition-all cursor-pointer border focus:outline-none focus:ring-2 focus:ring-primary-500/40"
              [class.bg-white]="activeConversationId() === conv.id"
              [class.dark:bg-slate-900]="activeConversationId() === conv.id"
              [class.border-primary-500]="activeConversationId() === conv.id"
              [class.shadow-2xs]="activeConversationId() === conv.id"
              [class.text-primary-700]="activeConversationId() === conv.id"
              [class.dark:text-primary-300]="activeConversationId() === conv.id"
              [class.border-transparent]="activeConversationId() !== conv.id"
              [class.hover:bg-slate-100]="activeConversationId() !== conv.id"
              [class.dark:hover:bg-slate-800/60]="activeConversationId() !== conv.id"
              [class.text-slate-700]="activeConversationId() !== conv.id"
              [class.dark:text-slate-300]="activeConversationId() !== conv.id"
            >
              <div class="min-w-0 flex-1 pr-1.5">
                <p
                  class="font-medium truncate m-0"
                  [fastHighlight]="searchHistoryTerm()"
                  [fastHighlightText]="conv.title || 'Conversation'"
                ></p>
                <span class="text-[10px] text-slate-400 dark:text-slate-500 block mt-0.5">
                  {{ formatRelativeTime(conv.lastMessageAt || conv.createdAt) }}
                </span>
              </div>
              <span
                class="shrink-0 opacity-100 md:opacity-0 md:group-hover:opacity-100 focus-within:opacity-100 transition-opacity"
                (click)="$event.stopPropagation()"
                (keydown)="$event.stopPropagation()"
              >
                <fast-popconfirm
                  title="Delete this thread?"
                  description="This conversation and all its messages will be permanently removed."
                  confirmLabel="Delete"
                  cancelLabel="Cancel"
                  tone="danger"
                  placement="bottom-end"
                  (confirmed)="onDeleteThread.emit(conv.id)"
                >
                  <button
                    slot="trigger"
                    type="button"
                    title="Delete thread"
                    aria-label="Delete thread"
                    class="p-1 text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40 rounded transition-colors cursor-pointer"
                  >
                    <fast-icon icon="delete" className="w-3.5 h-3.5" />
                  </button>
                </fast-popconfirm>
              </span>
            </div>
          }
        }
      </div>
    </div>
  `
})
export class CopilotHistoryComponent {
  protected readonly clockIcon = Clock;
  protected readonly messageSquareIcon = MessageSquare;

  conversations = input<ConversationDto[]>([]);
  activeConversationId = input<string | null>(null);
  isLoadingHistory = input<boolean>(false);

  onSelectThread = output<string>();
  onDeleteThread = output<string>();
  onNewThread = output<void>();

  searchHistoryTerm = signal<string>('');

  filteredConversations = computed(() => {
    const term = this.searchHistoryTerm().trim().toLowerCase();
    const list = this.conversations();
    if (!term) return list;
    return list.filter(c => (c.title || '').toLowerCase().includes(term));
  });

  formatRelativeTime(isoDate?: string): string {
    if (!isoDate) return '';
    try {
      const date = new Date(isoDate);
      const diffMs = Date.now() - date.getTime();
      const diffMins = Math.floor(diffMs / 60000);
      if (diffMins < 1) return 'Just now';
      if (diffMins < 60) return `${diffMins}m ago`;
      const diffHours = Math.floor(diffMins / 60);
      if (diffHours < 24) return `${diffHours}h ago`;
      const diffDays = Math.floor(diffHours / 24);
      if (diffDays < 7) return `${diffDays}d ago`;
      return date.toLocaleDateString();
    } catch {
      return '';
    }
  }
}
