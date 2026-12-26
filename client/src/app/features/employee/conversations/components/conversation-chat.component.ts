import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  EventEmitter,
  Input,
  OnInit,
  Output,
  PLATFORM_ID,
  ViewChild,
  computed,
  inject,
  signal,
} from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Observable } from 'rxjs';
import {
  FastAlertComponent,
  FastButtonComponent,
  FastIconComponent,
  FastIconNode,
  FastProgressBarComponent,
  FastSkeletonCardComponent,
  FastSkeletonItemComponent,
  FastStatusBadgeComponent,
  FastTooltipComponent,
  FastUiToastService,
} from '@primecoderin/fast-ui-angular';
import { createClipboard } from '@primecoderin/fast-ui-angular/signals';
import {
  BookOpen,
  Briefcase,
  FileText,
  HelpCircle,
  Loader2,
  Menu,
  MessageSquare,
  Share2,
  Shield,
  Sparkles,
  Users,
  Wallet,
} from 'lucide';
import {
  ConversationDetailDto,
  ConversationService,
  MessageDto,
  SuggestedQuestionDto,
} from '@core/services/conversation.service';
import { AgentLiveStatus } from '@core/services/copilot.service';
import { DocumentService } from '@core/services/document.service';
import { SavedAnswerService } from '@core/services/saved-answer.service';
import { UserService } from '@core/services/user.service';
import { ApiMessages } from '@core/constants/api-messages';
import { AppRoutes } from '@core/constants/app-routes';
import { isAdminRole } from '@core/utils/format.utils';
import { ChatMessageBubbleComponent } from '@shared/components/chat-message-bubble/chat-message-bubble.component';
import { ChatInputBarComponent } from './chat-input-bar.component';
import { ChunkPreviewDrawerComponent } from '@shared/components/chunk-preview-drawer/chunk-preview-drawer.component';

/**
 * Orchestrates the active conversation chat interface: suggestion cards, chat header actions,
 * message feed delegation, admin-gated file attachment, and chunk previews.
 */
@Component({
  selector: 'app-conversation-chat',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    FastAlertComponent,
    FastButtonComponent,
    FastIconComponent,
    FastProgressBarComponent,
    FastSkeletonCardComponent,
    FastSkeletonItemComponent,
    FastStatusBadgeComponent,
    FastTooltipComponent,
    ChatMessageBubbleComponent,
    ChatInputBarComponent,
    ChunkPreviewDrawerComponent,
  ],
  templateUrl: './conversation-chat.component.html',
})
export class ConversationChatComponent implements OnInit {
  private readonly savedAnswerService = inject(SavedAnswerService);
  private readonly conversationService = inject(ConversationService);
  private readonly documentService = inject(DocumentService);
  private readonly userService = inject(UserService);
  private readonly toastService = inject(FastUiToastService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly platformId = inject(PLATFORM_ID);

  protected readonly menuIcon = Menu;
  protected readonly messageSquareIcon = MessageSquare;
  protected readonly shareIcon = Share2;
  protected readonly sparklesIcon = Sparkles;
  protected readonly loaderIcon = Loader2;

  private readonly clipboard = createClipboard();

  @Input({ required: true }) conversation: ConversationDetailDto | null = null;
  @Input({ required: true }) isLoading = false;
  @Input({ required: true }) isSending = false;
  @Input() currentLiveStatus: AgentLiveStatus | null = null;
  @Input({ required: true }) error = '';

  @Output() onNewConversation = new EventEmitter<void>();
  @Output() onSendMessage = new EventEmitter<string>();
  @Output() onRetry = new EventEmitter<void>();
  @Output() onToggleSidebar = new EventEmitter<void>();
  @Output() onIntakeSubmitted = new EventEmitter<{ actionTarget: string; values: Record<string, unknown> }>();

  @ViewChild('messagesEnd') private messagesEnd?: ElementRef<HTMLDivElement>;
  @ViewChild('chatInputBar') private chatInputBar?: ChatInputBarComponent;
  @ViewChild('chunkDrawer') private chunkDrawer?: ChunkPreviewDrawerComponent;
  @ViewChild('fileInput') private fileInput?: ElementRef<HTMLInputElement>;

  suggestions = signal<SuggestedQuestionDto[]>([]);
  isLoadingSuggestions = signal<boolean>(false);
  isSharing = signal<boolean>(false);
  isUploadingFile = signal<boolean>(false);
  uploadPercent = signal<number | null>(null);

  readonly canUploadDocuments = computed(() =>
    isAdminRole(this.userService.activeTenant()?.role)
  );

  private readonly savedMessageIds = signal(new Set<string>());

  private readonly defaultSuggestions: SuggestedQuestionDto[] = [
    { question: 'How do I request time off?', iconClass: 'file' },
    { question: 'What is our remote work policy?', iconClass: 'users' },
    { question: 'How do I submit expenses?', iconClass: 'wallet' },
  ];

  ngOnInit(): void {
    this.loadSuggestions();
    this.hydrateSavedAnswers();
  }

  loadSuggestions(): void {
    this.isLoadingSuggestions.set(true);
    this.conversationService
      .getSuggestions()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (data) => {
          this.suggestions.set(data && data.length > 0 ? data : this.defaultSuggestions);
          this.isLoadingSuggestions.set(false);
        },
        error: () => {
          this.suggestions.set(this.defaultSuggestions);
          this.isLoadingSuggestions.set(false);
        },
      });
  }

  getSuggestionIcon(iconClass?: string): FastIconNode {
    const key = (iconClass || '').toLowerCase();
    if (key.includes('user') || key.includes('team')) return Users;
    if (key.includes('wallet') || key.includes('dollar') || key.includes('money')) return Wallet;
    if (key.includes('shield') || key.includes('lock')) return Shield;
    if (key.includes('briefcase') || key.includes('work')) return Briefcase;
    if (key.includes('book') || key.includes('guide')) return BookOpen;
    if (key.includes('help') || key.includes('question')) return HelpCircle;
    return FileText;
  }

  selectSuggestion(questionText: string): void {
    this.chatInputBar?.setValue(questionText);
  }

  shareConversation(): void {
    if (!this.conversation?.id || this.conversation.messages.length === 0 || this.isSharing()) return;
    this.isSharing.set(true);

    this.conversationService
      .shareConversation(this.conversation.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: async (res) => {
          this.isSharing.set(false);
          const origin = isPlatformBrowser(this.platformId) ? window.location.origin : '';
          const active = this.userService.activeTenant();
          const roleSegment = isAdminRole(active?.role) ? 'employer' : 'employee';
          const path = active?.tenantSlug
            ? AppRoutes.WorkspaceSharedConversation(active.tenantSlug, roleSegment, res.token)
            : `/${roleSegment}/conversations/shared/${encodeURIComponent(res.token)}`;
          const shareUrl = `${origin}${path}`;

          const ok = await this.clipboard.copy(shareUrl);
          if (ok) {
            this.toastService.success(ApiMessages.ShareLinkCopied.detail);
          } else {
            this.toastService.info(`${ApiMessages.ShareLinkCopied.summary}: ${shareUrl}`);
          }
        },
        error: () => {
          this.isSharing.set(false);
          this.toastService.error(ApiMessages.ShareLinkFailed.detail);
        },
      });
  }

  isSaved(messageId: string): boolean {
    return this.savedMessageIds().has(messageId);
  }

  toggleSave(messageId: string): void {
    if (!messageId || messageId.startsWith('temp-')) return;

    const currentlySaved = this.isSaved(messageId);
    this.savedMessageIds.update(s => {
      const next = new Set(s);
      if (currentlySaved) next.delete(messageId);
      else next.add(messageId);
      return next;
    });

    const request$: Observable<unknown> = currentlySaved
      ? this.savedAnswerService.unsaveAnswer(messageId)
      : this.savedAnswerService.saveAnswer(messageId);

    request$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      error: () => {
        this.savedMessageIds.update(s => {
          const next = new Set(s);
          if (currentlySaved) next.add(messageId);
          else next.delete(messageId);
          return next;
        });
        this.toastService.error(ApiMessages.SavedAnswerRemoveFailed.detail);
      },
    });
  }

  toggleFeedback(event: { message: MessageDto; rating: 1 | 2 }): void {
    const { message, rating } = event;
    if (!this.conversation?.id || message.id.startsWith('temp-')) return;

    const prevRating = message.feedback;
    message.feedback = rating;

    this.conversationService
      .submitFeedback(this.conversation.id, message.id, rating, undefined)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        error: () => {
          message.feedback = prevRating;
        },
      });
  }

  openPreview(chunkId: string): void {
    this.chunkDrawer?.open(chunkId);
  }

  scrollToBottom(): void {
    if (!isPlatformBrowser(this.platformId)) return;
    try {
      this.messagesEnd?.nativeElement?.scrollIntoView({ behavior: 'auto' });
    } catch {
      // Ignore scrolling failures when view is detached.
    }
  }

  onAttachClick(): void {
    if (!this.canUploadDocuments()) return;
    this.fileInput?.nativeElement?.click();
  }

  onFileSelected(event: Event): void {
    if (!this.canUploadDocuments()) return;
    const input = event.target as HTMLInputElement;
    if (!input.files || input.files.length === 0) return;
    const file = input.files[0];
    input.value = '';

    this.isUploadingFile.set(true);
    this.uploadPercent.set(0);
    this.toastService.info(ApiMessages.DocumentUploading.detail(file.name));

    this.documentService
      .uploadDocument(file)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (progress) => {
          this.uploadPercent.set(progress.document ? 100 : Math.min(progress.percent ?? 0, 95));
          if (progress.document) {
            this.isUploadingFile.set(false);
            this.uploadPercent.set(null);
            this.toastService.success(ApiMessages.DocumentUploadedProcessing.detail(file.name));
            const currentVal = this.chatInputBar?.question?.trim() || '';
            const prompt = currentVal
              ? `${currentVal} (regarding ${file.name})`
              : `Summarize the key information in ${file.name}`;
            this.chatInputBar?.setValue(prompt);
          }
        },
        error: () => {
          this.isUploadingFile.set(false);
          this.uploadPercent.set(null);
          this.toastService.error(ApiMessages.UploadFailed.detail);
        },
      });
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
          // Silently retain empty set until user toggles bookmarks.
        },
      });
  }
}
