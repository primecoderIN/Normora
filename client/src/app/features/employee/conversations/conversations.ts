import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnDestroy,
  OnInit,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subscription, firstValueFrom } from 'rxjs';
import { FastUiToastService } from '@primecoderin/fast-ui-angular';
import {
  ConversationDetailDto,
  ConversationDto,
  ConversationService,
  MessageDto,
} from '@core/services/conversation.service';
import { AgentLiveStatus } from '@core/services/copilot.service';
import { RealtimeStateService } from '@core/services/realtime-state.service';
import { ConversationStreamService } from '@core/services/conversation-stream.service';
import { createAssistantStreamSession } from '@core/utils/conversation-stream.reducer';
import { ApiMessages } from '@core/constants/api-messages';
import { ConversationSidebarComponent } from './components/conversation-sidebar.component';
import { ConversationChatComponent } from './components/conversation-chat.component';

@Component({
  selector: 'app-conversations',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block h-full' },
  imports: [
    CommonModule,
    ConversationSidebarComponent,
    ConversationChatComponent,
  ],
  template: `
    <div class="flex h-full min-h-0 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden relative">
      <!-- Desktop Persistent Sidebar -->
      <div class="hidden md:flex md:w-72 lg:w-80 shrink-0 h-full min-h-0">
        <app-conversation-sidebar
          class="flex flex-col flex-1 min-h-0 w-full"
          [conversations]="sortedConversations()"
          [activeId]="activeId()"
          [isLoading]="isLoadingList()"
          [error]="listError()"
          [deletingId]="isDeletingId()"
          (onSelect)="onSidebarSelect($event)"
          (onNewConversation)="startBlankConversation()"
          (onDelete)="deleteConversation($event)"
          (onLoadMore)="loadMoreConversations()"
        />
      </div>

      <!-- Mobile Slide-Over Sidebar -->
      @if (showMobileSidebar()) {
        <div
          class="fixed inset-0 md:hidden z-30 bg-slate-950/40 backdrop-blur-xs"
          (click)="showMobileSidebar.set(false)"
          aria-hidden="true"
        ></div>
        <div class="absolute inset-y-0 left-0 z-40 h-full flex md:hidden shadow-xl">
          <app-conversation-sidebar
            class="flex flex-col flex-1 min-h-0 w-72"
            [conversations]="sortedConversations()"
            [activeId]="activeId()"
            [isLoading]="isLoadingList()"
            [error]="listError()"
            [deletingId]="isDeletingId()"
            (onSelect)="onSidebarSelect($event)"
            (onNewConversation)="startBlankConversation()"
            (onDelete)="deleteConversation($event)"
            (onLoadMore)="loadMoreConversations()"
          />
        </div>
      }

      <!-- Single Persistent Chat Instance (never destroyed on viewport resize) -->
      <div class="flex flex-col flex-1 min-w-0 h-full min-h-0">
        <app-conversation-chat
          #chatComponent
          class="flex flex-col flex-1 min-w-0 min-h-0 h-full"
          [conversation]="activeConversation()"
          [isLoading]="isLoadingMessages()"
          [isSending]="isSending()"
          [currentLiveStatus]="currentLiveStatus()"
          [error]="chatError()"
          (onNewConversation)="startBlankConversation()"
          (onSendMessage)="sendMessage($event)"
          (onRetry)="retryLastMessage()"
          (onToggleSidebar)="showMobileSidebar.set(!showMobileSidebar())"
          (onIntakeSubmitted)="handleIntakeSubmission($event)"
        />
      </div>
    </div>
  `,
})
export class Conversations implements OnInit, OnDestroy {
  private readonly conversationService = inject(ConversationService);
  private readonly realtimeStateService = inject(RealtimeStateService);
  private readonly streamService = inject(ConversationStreamService);
  private readonly toastService = inject(FastUiToastService);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);

  private readonly chatComponent = viewChild<ConversationChatComponent>('chatComponent');

  conversations = signal<ConversationDto[]>([]);
  activeConversation = signal<ConversationDetailDto | null>(null);
  showMobileSidebar = signal(false);

  limit = 20;
  offset = 0;
  hasMore = true;
  isLoadingMore = false;

  isLoadingList = signal(false);
  isLoadingMessages = signal(false);
  isSending = signal(false);
  currentLiveStatus = signal<AgentLiveStatus | null>(null);
  isDeletingId = signal<string | null>(null);

  listError = signal('');
  chatError = signal('');

  private lastSentText = '';
  private activeStreamAbort?: AbortController;
  private activeSelectSub?: Subscription;

  readonly sortedConversations = computed(() =>
    [...this.conversations()].sort(
      (a, b) => new Date(b.lastMessageAt).getTime() - new Date(a.lastMessageAt).getTime()
    )
  );

  readonly activeId = computed(() => this.activeConversation()?.id || null);

  ngOnInit(): void {
    this.startBlankConversation();
    this.loadConversations();

    this.route.queryParamMap
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(params => {
        const conversationId = params.get('conversationId');
        if (conversationId && conversationId !== this.activeId()) {
          this.selectConversation(conversationId);
        }
      });
  }

  ngOnDestroy(): void {
    this.abortActiveStream();
    this.activeSelectSub?.unsubscribe();
  }

  loadConversations(append = false): void {
    if (!append) {
      this.isLoadingList.set(true);
      this.offset = 0;
      this.hasMore = true;
    } else {
      if (!this.hasMore || this.isLoadingMore) return;
      this.isLoadingMore = true;
    }

    this.listError.set('');
    this.conversationService
      .getConversations(this.limit, this.offset)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: list => {
          if (list.length < this.limit) {
            this.hasMore = false;
          }
          this.offset += list.length;

          if (append) {
            this.conversations.update(curr => [...curr, ...list]);
            this.isLoadingMore = false;
          } else {
            this.conversations.set(list);
            this.isLoadingList.set(false);
          }
        },
        error: () => {
          this.listError.set(ApiMessages.ConversationsLoadFailed);
          this.isLoadingList.set(false);
          this.isLoadingMore = false;
        },
      });
  }

  loadMoreConversations(): void {
    this.loadConversations(true);
  }

  onSidebarSelect(id: string): void {
    this.showMobileSidebar.set(false);
    this.selectConversation(id);
  }

  selectConversation(id: string): void {
    if (this.activeId() === id) return;
    this.abortActiveStream();
    this.activeSelectSub?.unsubscribe();

    this.chatError.set('');
    this.isLoadingMessages.set(true);
    this.isSending.set(false);
    this.currentLiveStatus.set(null);

    this.activeSelectSub = this.conversationService.getConversation(id).subscribe({
      next: detail => {
        this.activeConversation.set(detail);
        this.isLoadingMessages.set(false);
        this.scrollChatToBottom();
      },
      error: () => {
        this.chatError.set(ApiMessages.ConversationLoadFailed);
        this.isLoadingMessages.set(false);
      },
    });
  }

  startBlankConversation(): void {
    this.abortActiveStream();
    this.activeSelectSub?.unsubscribe();
    this.showMobileSidebar.set(false);
    this.isSending.set(false);
    this.currentLiveStatus.set(null);
    this.activeConversation.set({
      id: '',
      title: 'New conversation',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      lastMessageAt: new Date().toISOString(),
      messages: [],
    });
    this.chatError.set('');
  }

  deleteConversation(id: string): void {
    if (this.activeId() === id) {
      this.abortActiveStream();
    }

    this.isDeletingId.set(id);
    this.conversationService
      .deleteConversation(id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.conversations.update(list => list.filter(c => c.id !== id));
          this.offset = Math.max(0, this.offset - 1);
          if (this.activeId() === id) {
            this.startBlankConversation();
          }
          this.isDeletingId.set(null);
        },
        error: () => {
          this.isDeletingId.set(null);
          this.toastService.error(ApiMessages.ConversationDeleteFailed.detail);
        },
      });
  }

  handleIntakeSubmission(payload: { actionTarget: string; values: Record<string, unknown> }): void {
    const formatted = Object.entries(payload.values)
      .filter(([, value]) => value !== null && value !== undefined && String(value).trim() !== '')
      .map(([key, value]) => `- ${key}: ${String(value)}`)
      .join('\n');
    if (!formatted) return;
    void this.sendMessage(`Submitted details for ${payload.actionTarget}:\n${formatted}`);
  }

  retryLastMessage(): void {
    if (this.lastSentText) {
      this.chatError.set('');
      void this.sendMessage(this.lastSentText);
    }
  }

  async sendMessage(text: string): Promise<void> {
    let conv = this.activeConversation();
    if (!conv || this.isSending()) return;

    this.abortActiveStream();
    const abortController = new AbortController();
    this.activeStreamAbort = abortController;

    this.isSending.set(true);
    this.currentLiveStatus.set({ stage: 'thinking', message: 'Thinking...' });
    this.chatError.set('');
    this.lastSentText = text;

    if (!conv.id) {
      try {
        const newConv = await firstValueFrom(this.conversationService.createConversation());
        if (abortController.signal.aborted) return;
        conv = { ...newConv, messages: [] };
        this.activeConversation.set(conv);
        this.conversations.update(list => [newConv, ...list]);
        this.offset += 1;
      } catch {
        this.chatError.set(ApiMessages.ConversationStartFailed);
        this.isSending.set(false);
        this.currentLiveStatus.set(null);
        return;
      }
    }

    const conversationId = conv.id;
    const isStillCurrent = () =>
      !abortController.signal.aborted && this.activeId() === conversationId;

    const optimisticUser: MessageDto = {
      id: `temp-user-${crypto.randomUUID()}`,
      role: 'User',
      content: text,
      createdAt: new Date().toISOString(),
      rewritten: false,
      citations: [],
    };

    this.activeConversation.update(c =>
      c && c.id === conversationId ? { ...c, messages: [...c.messages, optimisticUser] } : c
    );
    this.scrollChatToBottom();

    const session = createAssistantStreamSession({
      isActive: isStillCurrent,
      onStatusChange: (status) => this.currentLiveStatus.set(status),
      onDataChanged: () => this.realtimeStateService.notifyDataChanged(),
      onStateSnapshot: (version) => this.realtimeStateService.handleStateSnapshot(version),
      onError: (errMsg) => this.chatError.set(errMsg),
      onUpsertAssistant: (assistant, previousId) => {
        const matchId = previousId ?? assistant.id;
        this.activeConversation.update(c => {
          if (!c || c.id !== conversationId) return c;
          const idx = c.messages.findIndex(m => m.id === matchId || m.id === assistant.id);
          if (idx === -1) return { ...c, messages: [...c.messages, assistant] };
          const next = [...c.messages];
          next[idx] = assistant;
          return { ...c, messages: next };
        });
        this.scrollChatToBottom();
      },
    });

    try {
      await this.streamService.streamMessage(
        {
          conversationId,
          question: text,
          limit: 5,
          signal: abortController.signal,
        },
        session.callbacks
      );

      if (isStillCurrent()) {
        this.loadConversations();
      }
    } catch (err: unknown) {
      if (abortController.signal.aborted) return;
      const errorMsg = err instanceof Error ? err.message : ApiMessages.ConversationStreamFailed;
      this.chatError.set(errorMsg);
      this.activeConversation.update(c =>
        c && c.id === conversationId
          ? { ...c, messages: c.messages.filter(m => m.id !== optimisticUser.id) }
          : c
      );
    } finally {
      if (this.activeStreamAbort === abortController) {
        this.activeStreamAbort = undefined;
        this.isSending.set(false);
        this.currentLiveStatus.set(null);
      }
    }
  }

  private abortActiveStream(): void {
    if (this.activeStreamAbort) {
      this.activeStreamAbort.abort();
      this.activeStreamAbort = undefined;
    }
  }

  private scrollChatToBottom(): void {
    setTimeout(() => this.chatComponent()?.scrollToBottom());
  }
}
