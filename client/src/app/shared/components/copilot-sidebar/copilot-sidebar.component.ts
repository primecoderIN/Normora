import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  HostListener,
  PLATFORM_ID,
  effect,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Observable } from 'rxjs';
import {
  FastAlertComponent,
  FastIconComponent,
  FastKbdComponent,
  FastTagComponent,
  FastTooltipComponent,
  FastUiToastService,
} from '@primecoderin/fast-ui-angular';
import {
  ArrowRight,
  Compass,
  History,
  Loader2,
  Maximize2,
  Minimize2,
  Plus,
  Sparkles,
  X,
  Zap,
} from 'lucide';
import { CopilotService } from '@core/services/copilot.service';
import { CommandPaletteService } from '@core/services/command-palette.service';
import { SavedAnswerService } from '@core/services/saved-answer.service';
import { ConversationService, MessageDto } from '@core/services/conversation.service';
import { ApiMessages } from '@core/constants/api-messages';
import { ChunkPreviewDrawerComponent } from '../chunk-preview-drawer/chunk-preview-drawer.component';
import { ChatMessageBubbleComponent } from '../chat-message-bubble/chat-message-bubble.component';
import { CopilotHistoryComponent } from './components/copilot-history.component';
import { CopilotInputComponent } from './components/copilot-input.component';

/**
 * Omnipresent Copilot Sidebar component implementing the CopilotKit / AG-UI architecture.
 * Mounts ChunkPreviewDrawerComponent outside the transformed drawer panel so overlays cover the full viewport.
 */
@Component({
  selector: 'app-copilot-sidebar',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    FastAlertComponent,
    FastIconComponent,
    FastKbdComponent,
    FastTagComponent,
    FastTooltipComponent,
    ChunkPreviewDrawerComponent,
    ChatMessageBubbleComponent,
    CopilotHistoryComponent,
    CopilotInputComponent,
  ],
  template: `
    <!-- Floating Copilot Launch Trigger Pill -->
    @if (!copilotService.isOpen()) {
      <div class="fixed bottom-6 right-6 z-40">
        <fast-tooltip content="Normora Copilot (Ctrl+J)" placement="start">
          <button
            type="button"
            (click)="copilotService.open()"
            aria-label="Open Normora Copilot"
            class="flex items-center gap-2.5 px-4 py-3 bg-linear-to-r from-primary-600 via-indigo-600 to-purple-600 hover:from-primary-500 hover:to-indigo-500 text-white rounded-full shadow-lg shadow-primary-500/30 hover:shadow-primary-500/50 hover:scale-105 active:scale-95 transition-all duration-200 cursor-pointer border border-white/20 group"
          >
            <div class="relative flex items-center justify-center">
              <fast-icon [icon]="sparklesIcon" className="w-4 h-4 animate-pulse" />
              <span class="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-emerald-400 ring-2 ring-white"></span>
            </div>
            <span class="text-xs font-bold tracking-wide">Copilot</span>
            <fast-kbd [keys]="['Ctrl', 'J']" className="hidden sm:inline-flex bg-white/20! text-white! border-white/25!" />
          </button>
        </fast-tooltip>
      </div>
    }

    <!-- Mobile Drawer Backdrop -->
    @if (copilotService.isOpen() && !copilotService.isExpanded()) {
      <div
        (click)="copilotService.close()"
        class="fixed inset-0 z-40 bg-slate-950/50 backdrop-blur-xs md:hidden transition-opacity"
        aria-hidden="true"
      ></div>
    }

    <!-- Slide-Out Copilot Drawer Panel / Fullscreen Workstation -->
    <aside
      class="fixed top-0 right-0 h-full z-50 bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 shadow-2xl flex transition-all duration-300 ease-in-out"
      [class.w-full]="true"
      [class.inset-0]="copilotService.isExpanded()"
      [class.sm:w-[460px]]="!copilotService.isExpanded()"
      [class.md:w-[500px]]="!copilotService.isExpanded()"
      [class.translate-x-0]="copilotService.isOpen()"
      [class.translate-x-full]="!copilotService.isOpen()"
      [class.pointer-events-none]="!copilotService.isOpen()"
      aria-label="Copilot Assistant"
      [attr.aria-hidden]="!copilotService.isOpen()"
    >
      <!-- History Drawer (Always visible on md+ when expanded, toggleable on mobile & docked mode) -->
      @if (copilotService.showHistoryPane() || copilotService.isExpanded()) {
        <app-copilot-history
          [class.hidden]="copilotService.isExpanded() && !copilotService.showHistoryPane()"
          [class.md:flex]="copilotService.isExpanded()"
          [conversations]="copilotService.conversations()"
          [activeConversationId]="copilotService.activeConversationId()"
          [isLoadingHistory]="copilotService.isLoadingHistory()"
          (onSelectThread)="selectThread($event)"
          (onDeleteThread)="deleteThread($event)"
          (onNewThread)="resetThread()"
        />
      }

      <!-- Main Copilot Chat Area -->
      <div class="flex-1 flex flex-col h-full min-w-0">
        <!-- Header -->
        <div class="flex items-center justify-between p-3.5 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shrink-0">
          <div class="flex items-center gap-2.5 min-w-0">
            <!-- History Toggle Button (Always visible on mobile, or when docked) -->
            <fast-tooltip
              [content]="copilotService.showHistoryPane() ? 'Hide past threads' : 'Show past threads'"
              placement="bottom"
              [class.md:hidden]="copilotService.isExpanded()"
            >
              <button
                type="button"
                (click)="copilotService.toggleHistoryPane()"
                [attr.aria-label]="copilotService.showHistoryPane() ? 'Hide past threads' : 'Show past threads'"
                class="flex items-center justify-center w-8 h-8 text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer shrink-0"
              >
                <fast-icon [icon]="historyIcon" className="w-4 h-4" />
              </button>
            </fast-tooltip>

            <div class="flex items-center justify-center w-8 h-8 rounded-xl bg-linear-to-br from-primary-600 to-indigo-600 text-white shrink-0 shadow-xs">
              <fast-icon [icon]="sparklesIcon" className="w-4 h-4" />
            </div>

            <div class="min-w-0">
              <div class="flex items-center gap-1.5">
                <span class="text-xs font-bold text-slate-900 dark:text-white truncate">Normora Copilot</span>
                <fast-tag tone="brand" size="small">AI</fast-tag>
              </div>
              <div class="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1 truncate mt-0.5">
                <fast-icon [icon]="compassIcon" className="w-3 h-3 text-primary-500 shrink-0" />
                <span class="font-medium text-slate-700 dark:text-slate-300 truncate">{{ copilotService.activeContext().pageTitle }}</span>
              </div>
            </div>
          </div>

          <!-- Header Action Buttons -->
          <div class="flex items-center gap-1 shrink-0">
            <fast-tooltip content="New conversation" placement="bottom">
              <button
                type="button"
                (click)="resetThread()"
                aria-label="Reset Copilot conversation"
                class="flex items-center justify-center w-8 h-8 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/50 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
              >
                <fast-icon [icon]="plusIcon" className="w-4 h-4" />
              </button>
            </fast-tooltip>
            <fast-tooltip
              [content]="copilotService.isExpanded() ? 'Dock to sidebar' : 'Expand to full screen'"
              placement="bottom"
            >
              <button
                type="button"
                (click)="copilotService.toggleExpanded()"
                [attr.aria-label]="copilotService.isExpanded() ? 'Dock Copilot to sidebar' : 'Expand Copilot to full screen'"
                class="flex items-center justify-center w-8 h-8 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/50 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
              >
                <fast-icon [icon]="copilotService.isExpanded() ? minimizeIcon : maximizeIcon" className="w-4 h-4" />
              </button>
            </fast-tooltip>
            <fast-tooltip content="Close (Esc)" placement="bottom">
              <button
                type="button"
                (click)="copilotService.close()"
                aria-label="Close Copilot"
                class="flex items-center justify-center w-8 h-8 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/50 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
              >
                <fast-icon [icon]="closeIcon" className="w-4 h-4" />
              </button>
            </fast-tooltip>
          </div>
        </div>

        <!-- Persona Quick Selector Strip -->
        <div class="px-3.5 py-1.5 border-b border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/60 flex items-center gap-1.5 overflow-x-auto custom-scrollbar flex-none">
          @for (persona of copilotService.personas; track persona.id) {
            <button
              type="button"
              (click)="copilotService.setPersona(persona.id)"
              [title]="persona.description"
              class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-semibold border transition-all cursor-pointer shrink-0"
              [class.bg-white]="copilotService.activePersonaId() === persona.id"
              [class.dark:bg-slate-800]="copilotService.activePersonaId() === persona.id"
              [class.border-slate-300]="copilotService.activePersonaId() === persona.id"
              [class.dark:border-slate-600]="copilotService.activePersonaId() === persona.id"
              [class.shadow-2xs]="copilotService.activePersonaId() === persona.id"
              [class.text-slate-900]="copilotService.activePersonaId() === persona.id"
              [class.dark:text-white]="copilotService.activePersonaId() === persona.id"
              [class.border-transparent]="copilotService.activePersonaId() !== persona.id"
              [class.text-slate-500]="copilotService.activePersonaId() !== persona.id"
              [class.dark:text-slate-400]="copilotService.activePersonaId() !== persona.id"
              [class.hover:bg-slate-200/50]="copilotService.activePersonaId() !== persona.id"
              [class.dark:hover:bg-slate-800/50]="copilotService.activePersonaId() !== persona.id"
            >
              <fast-icon [icon]="persona.icon" className="w-3 h-3" [class]="persona.colorClass" />
              <span>{{ persona.name }}</span>
            </button>
          }
        </div>

        <!-- Messages Scroll Area -->
        <div
          #messageFeed
          class="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar bg-slate-50/40 dark:bg-slate-950/30 flex flex-col"
        >
          @if (copilotService.messages().length === 0) {
            <div class="flex flex-col items-center justify-center text-center py-8 px-2 space-y-4">
              <div class="w-12 h-12 rounded-2xl bg-linear-to-br from-primary-500/20 to-indigo-500/20 border border-primary-500/30 flex items-center justify-center text-primary-600 dark:text-primary-400 shadow-inner">
                <fast-icon [icon]="zapIcon" className="w-5 h-5" />
              </div>
              <div>
                <h3 class="text-sm font-bold text-slate-900 dark:text-white">Workspace Intelligence</h3>
                <p class="text-xs text-slate-500 dark:text-slate-400 max-w-xs mt-1">
                  Ask questions grounded in company policies, documents, or current page context.
                </p>
              </div>

              <div class="w-full space-y-2 text-left pt-2">
                <div class="text-[11px] font-bold uppercase tracking-wider text-slate-400 px-1">
                  Suggested for {{ copilotService.activeContext().pageTitle }}
                </div>
                @for (prompt of copilotService.activeContext().suggestedPrompts; track prompt) {
                  <button
                    type="button"
                    (click)="submitPrompt(prompt)"
                    class="w-full text-left p-2.5 rounded-xl text-xs font-medium bg-white dark:bg-slate-800/80 hover:bg-primary-50 dark:hover:bg-primary-950/40 border border-slate-200 dark:border-slate-700/70 hover:border-primary-300 dark:hover:border-primary-700 text-slate-700 dark:text-slate-200 transition-all cursor-pointer shadow-2xs flex items-center justify-between group"
                  >
                    <span class="truncate pr-2">{{ prompt }}</span>
                    <fast-icon [icon]="arrowRightIcon" className="w-3.5 h-3.5 text-slate-400 group-hover:text-primary-600 dark:group-hover:text-primary-400 group-hover:translate-x-0.5 transition-all shrink-0" />
                  </button>
                }
              </div>
            </div>
          }

          @for (message of copilotService.messages(); track message.id; let isLast = $last) {
            <app-chat-message-bubble
              [message]="message"
              [isSaved]="savedMessageIds().has(message.id)"
              [isStreaming]="isLast && message.role === 'Assistant' && copilotService.isSending()"
              (onPreviewCitation)="openCitation($event)"
              (onToggleSave)="toggleSave($event)"
              (onToggleFeedback)="toggleFeedback($event)"
              (onIntakeSubmitted)="handleIntakeSubmission($event)"
            />
          }

          @if (copilotService.isSending() && copilotService.currentLiveStatus()) {
            <div class="flex items-center gap-2.5 px-3.5 py-2 bg-white dark:bg-slate-800 rounded-xl border border-primary-200/80 dark:border-primary-800/60 w-fit text-xs text-slate-700 dark:text-slate-300 shadow-2xs animate-pulse">
              <fast-icon [icon]="loaderIcon" className="w-3.5 h-3.5 animate-spin text-primary-600 dark:text-primary-400" />
              <span class="font-medium">{{ copilotService.currentLiveStatus()?.message || 'Thinking...' }}</span>
            </div>
          }

          @if (copilotService.error()) {
            <fast-alert tone="error" [description]="copilotService.error()!" />
          }
        </div>

        <!-- Input Composer -->
        <app-copilot-input
          [isSending]="copilotService.isSending()"
          (onSubmitPrompt)="submitPrompt($event)"
        />
      </div>
    </aside>

    <!-- Mounted OUTSIDE transformed <aside> so fixed overlay spans the entire viewport -->
    <app-chunk-preview-drawer #chunkDrawer />
  `
})
export class CopilotSidebarComponent {
  public readonly copilotService = inject(CopilotService);
  private readonly commandPaletteService = inject(CommandPaletteService);
  private readonly savedAnswerService = inject(SavedAnswerService);
  private readonly conversationService = inject(ConversationService);
  private readonly toastService = inject(FastUiToastService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly platformId = inject(PLATFORM_ID);

  protected readonly sparklesIcon = Sparkles;
  protected readonly historyIcon = History;
  protected readonly compassIcon = Compass;
  protected readonly plusIcon = Plus;
  protected readonly minimizeIcon = Minimize2;
  protected readonly maximizeIcon = Maximize2;
  protected readonly closeIcon = X;
  protected readonly zapIcon = Zap;
  protected readonly arrowRightIcon = ArrowRight;
  protected readonly loaderIcon = Loader2;

  private readonly messageFeed = viewChild<ElementRef<HTMLDivElement>>('messageFeed');
  private readonly chunkDrawer = viewChild<ChunkPreviewDrawerComponent>('chunkDrawer');

  readonly savedMessageIds = signal<Set<string>>(new Set());
  private savedHydrated = false;

  constructor() {
    effect(() => {
      if (this.copilotService.isOpen() && !this.savedHydrated) {
        this.savedHydrated = true;
        this.hydrateSavedAnswers();
      }
    });

    effect(() => {
      const messages = this.copilotService.messages();
      const status = this.copilotService.currentLiveStatus();
      const lastContentLength = messages.length > 0 ? messages[messages.length - 1].content.length : 0;
      if (!isPlatformBrowser(this.platformId)) return;
      if (messages.length > 0 || status || lastContentLength > 0) {
        requestAnimationFrame(() => {
          const el = this.messageFeed()?.nativeElement;
          if (el) {
            el.scrollTop = el.scrollHeight;
          }
        });
      }
    });
  }

  openCitation(chunkId: string): void {
    this.chunkDrawer()?.open(chunkId);
  }

  selectThread(id: string): void {
    void this.copilotService.selectConversation(id);
    this.copilotService.showHistoryPane.set(false);
  }

  deleteThread(id: string): void {
    void this.copilotService.deleteConversation(id);
  }

  resetThread(): void {
    this.copilotService.resetConversation();
  }

  submitPrompt(prompt: string): void {
    void this.copilotService.sendMessage(prompt);
  }

  handleIntakeSubmission(payload: { actionTarget: string; values: Record<string, unknown> }): void {
    const formatted = Object.entries(payload.values)
      .filter(([, value]) => value !== null && value !== undefined && String(value).trim() !== '')
      .map(([key, value]) => `- ${key}: ${String(value)}`)
      .join('\n');
    if (!formatted) return;
    this.submitPrompt(`Submitted details for ${payload.actionTarget}:\n${formatted}`);
  }

  toggleSave(messageId: string): void {
    if (!messageId || messageId.startsWith('temp-')) return;
    const currentlySaved = this.savedMessageIds().has(messageId);

    this.savedMessageIds.update(set => {
      const next = new Set(set);
      if (currentlySaved) next.delete(messageId);
      else next.add(messageId);
      return next;
    });

    const request$: Observable<unknown> = currentlySaved
      ? this.savedAnswerService.unsaveAnswer(messageId)
      : this.savedAnswerService.saveAnswer(messageId);

    request$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      error: () => {
        this.savedMessageIds.update(set => {
          const next = new Set(set);
          if (currentlySaved) next.add(messageId);
          else next.delete(messageId);
          return next;
        });
        this.toastService.error(ApiMessages.SavedAnswerRemoveFailed.detail);
      },
    });
  }

  toggleFeedback(event: { message: MessageDto; rating: 1 | 2 }): void {
    const convId = this.copilotService.activeConversationId();
    if (!convId || event.message.id.startsWith('temp-')) return;

    const previousRating = event.message.feedback;
    const nextRating = previousRating === event.rating ? undefined : event.rating;
    this.updateMessageFeedback(event.message.id, nextRating);

    if (nextRating !== undefined) {
      this.conversationService
        .submitFeedback(convId, event.message.id, nextRating)
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          error: () => this.updateMessageFeedback(event.message.id, previousRating),
        });
    }
  }

  @HostListener('window:keydown', ['$event'])
  handleGlobalShortcuts(event: KeyboardEvent): void {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'j') {
      event.preventDefault();
      this.copilotService.toggle();
    } else if (
      event.key === 'Escape' &&
      this.copilotService.isOpen() &&
      !this.chunkDrawer()?.visible() &&
      !this.commandPaletteService.isOpen()
    ) {
      this.copilotService.close();
    }
  }

  private hydrateSavedAnswers(): void {
    this.savedAnswerService
      .getSavedAnswers(100, 0)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (answers) => {
          this.savedMessageIds.set(new Set(answers.map(a => a.messageId)));
        },
        error: () => {
          this.savedHydrated = false;
        },
      });
  }

  private updateMessageFeedback(messageId: string, rating: 1 | 2 | undefined): void {
    this.copilotService.messages.update(list =>
      list.map(m => (m.id === messageId ? { ...m, feedback: rating } : m))
    );
  }
}
