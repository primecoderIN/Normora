import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  ViewChild,
  computed,
  inject,
  signal,
} from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  FastAlertComponent,
  FastButtonComponent,
  FastIconComponent,
  FastResultComponent,
  FastSkeletonItemComponent,
  FastTagComponent,
  FastTooltipComponent,
} from '@primecoderin/fast-ui-angular';
import { FastMessageBubbleComponent } from '@primecoderin/fast-ui-angular/ai';
import { FastWatermarkComponent } from '@primecoderin/fast-ui-angular/data';
import { createClipboard } from '@primecoderin/fast-ui-angular/signals';
import { ArrowLeft, Bookmark, Check, Copy, FileText, Plus } from 'lucide';
import { ConversationService, SharedConversationDetailDto } from '@core/services/conversation.service';
import { MarkdownSanitizerService } from '@core/services/markdown-sanitizer.service';
import { ChunkPreviewDrawerComponent } from '@shared/components/chunk-preview-drawer/chunk-preview-drawer.component';
import { ApiMessages } from '@core/constants/api-messages';
import { UserService } from '@core/services/user.service';
import { AppRoutes } from '@core/constants/app-routes';

/**
 * Fetches and displays a shared read-only conversation snapshot using Fast UI
 * <fast-message-bubble> and enterprise <fast-watermark> DLP overlay.
 */
@Component({
  selector: 'app-shared-conversation',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block h-full' },
  providers: [DatePipe],
  imports: [
    CommonModule,
    RouterModule,
    FastAlertComponent,
    FastButtonComponent,
    FastIconComponent,
    FastMessageBubbleComponent,
    FastResultComponent,
    FastSkeletonItemComponent,
    FastTagComponent,
    FastTooltipComponent,
    FastWatermarkComponent,
    ChunkPreviewDrawerComponent,
  ],
  templateUrl: './shared-conversation.html',
})
export class SharedConversationComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly conversationService = inject(ConversationService);
  private readonly userService = inject(UserService);
  private readonly datePipe = inject(DatePipe);
  private readonly destroyRef = inject(DestroyRef);
  public readonly sanitizer = inject(MarkdownSanitizerService);

  protected readonly arrowLeftIcon = ArrowLeft;
  protected readonly bookmarkIcon = Bookmark;
  protected readonly fileTextIcon = FileText;
  protected readonly copyIcon = Copy;
  protected readonly checkIcon = Check;
  protected readonly plusIcon = Plus;

  private readonly clipboard = createClipboard({ timeoutMs: 2000 });
  private copiedTimer: ReturnType<typeof setTimeout> | null = null;

  @ViewChild('chunkDrawer') private chunkDrawer?: ChunkPreviewDrawerComponent;

  conversation = signal<SharedConversationDetailDto | null>(null);
  isLoading = signal(true);
  errorMessage = signal('');
  copiedId = signal<string | null>(null);

  readonly watermarkText = computed(
    () => this.userService.activeTenantName() || 'Normora Confidential'
  );

  constructor() {
    this.destroyRef.onDestroy(() => {
      if (this.copiedTimer) clearTimeout(this.copiedTimer);
    });
  }

  ngOnInit(): void {
    this.route.paramMap
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(params => {
        const token = params.get('token');
        if (!token) {
          this.errorMessage.set(ApiMessages.InvalidShareToken);
          this.isLoading.set(false);
          return;
        }
        this.loadSharedConversation(token);
      });
  }

  loadSharedConversation(token: string): void {
    this.isLoading.set(true);
    this.errorMessage.set('');

    this.conversationService
      .getSharedConversation(token)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (data) => {
          this.conversation.set(data);
          this.isLoading.set(false);
        },
        error: () => {
          this.errorMessage.set(ApiMessages.SharedConversationNotFound);
          this.isLoading.set(false);
        },
      });
  }

  formatTime(createdAt: string): string {
    return this.datePipe.transform(createdAt, 'shortTime') ?? '';
  }

  goToConversations(): void {
    const slug = this.userService.activeTenant()?.tenantSlug || this.route.snapshot.paramMap.get('slug');
    const isEmployer = this.router.url.includes('/employer/');

    if (slug) {
      const target = isEmployer
        ? `${AppRoutes.WorkspaceRoot(slug)}/employer/conversations`
        : AppRoutes.WorkspaceEmployeeConversations(slug);
      void this.router.navigateByUrl(target);
      return;
    }

    const match = this.router.url.match(/\/app\/workspaces\/[^/]+/);
    const workspacePath = match ? match[0] : '';
    void this.router.navigateByUrl(`${workspacePath}/${isEmployer ? 'employer' : 'employee'}/conversations`);
  }

  copyToClipboard(text: string, id: string): void {
    void this.clipboard.copy(text).then((ok) => {
      if (!ok) return;
      this.copiedId.set(id);
      if (this.copiedTimer) clearTimeout(this.copiedTimer);
      this.copiedTimer = setTimeout(() => this.copiedId.set(null), 2000);
    });
  }

  openPreview(chunkId: string): void {
    this.chunkDrawer?.open(chunkId);
  }
}
