import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  Input,
  OnChanges,
  Output,
  inject,
  signal,
} from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import {
  FastAlertComponent,
  FastIconComponent,
  FastTooltipComponent,
} from '@primecoderin/fast-ui-angular';
import { FastTraceComponent, TraceStep } from '@primecoderin/fast-ui-angular/ai';
import { createClipboard } from '@primecoderin/fast-ui-angular/signals';
import {
  Bookmark,
  Check,
  Copy,
  FileText,
  RefreshCw,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
  User,
} from 'lucide';
import { MessageDto } from '@core/services/conversation.service';
import { MarkdownSanitizerService } from '@core/services/markdown-sanitizer.service';
import { formatRelevanceScore } from '@core/utils/format.utils';
import { ChatActionCardComponent } from './chat-action-card.component';

const TOOL_LABELS: Record<string, string> = {
  calculate_policy_limit: 'Calculating Policy Limit',
  escalate_hr_inquiry: 'Dispatching HR Escalation',
  search_company_documents: 'Retrieving Policy Sources',
  workspace_navigate: 'Navigating Workspace Portal',
  workspace_request_form: 'Requesting Input Parameters',
  suggestions_get_popular: 'Fetching Suggested Queries',
  conversations_list: 'Retrieving Conversations',
  conversations_share: 'Generating Shareable Link',
  conversations_delete: 'Deleting Conversation Thread',
  saved_answers_list: 'Retrieving Saved Answers',
  saved_answers_save: 'Saving Answer to Notebook',
  saved_answers_unsave: 'Removing Saved Answer',
  documents_search: 'Searching Documents',
  documents_list: 'Listing Workspace Documents',
  documents_get_metrics: 'Checking Storage & Metrics',
  documents_delete: 'Deleting Document',
  documents_upload_guide: 'Opening Document Uploader',
  workspace_list_departments: 'Listing Departments',
  workspace_create_department: 'Creating Department',
  workspace_update_department: 'Updating Department',
  workspace_delete_department: 'Deleting Department',
  workspace_list_employees: 'Listing Workspace Employees',
  workspace_invite_employee: 'Inviting Employee',
  workspace_remove_employee: 'Revoking Employee Access',
  workspace_update_employee_assignments: 'Updating Employee Assignments',
  workspace_list_user_groups: 'Listing User Security Groups',
  workspace_create_user_group: 'Creating User Group',
  workspace_update_user_group: 'Updating User Group',
  workspace_delete_user_group: 'Deleting User Group',
  workspace_update_group_members: 'Synchronizing Group Members',
  workspace_get_dashboard_summary: 'Loading Dashboard Analytics',
  workspace_get_audit_logs: 'Reviewing Audit Logs',
  workspace_get_subscription_usage: 'Checking Plan & Quotas',
  workspace_get_branding: 'Inspecting White-Label Branding',
  user_get_profile: 'Retrieving User Profile',
};

/**
 * Presents an individual chat message bubble (User or Assistant), collapsible Fast UI agent
 * execution traces (<fast-trace>), citations, outdated warnings, and bottom action controls.
 */
@Component({
  selector: 'app-chat-message-bubble',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    DatePipe,
    FastAlertComponent,
    FastIconComponent,
    FastTooltipComponent,
    FastTraceComponent,
    ChatActionCardComponent,
  ],
  template: `
    <div
      class="flex items-end gap-2.5 max-w-[92%] sm:max-w-[85%] md:max-w-[78%] msg-enter"
      [class.self-end]="message.role === 'User'"
      [class.flex-row-reverse]="message.role === 'User'"
      [class.self-start]="message.role === 'Assistant'"
    >
      <!-- Assistant Avatar -->
      @if (message.role === 'Assistant') {
        <div class="flex items-center justify-center flex-none w-8 h-8 bg-linear-to-br from-primary-50 to-purple-50 dark:from-primary-950/60 dark:to-purple-950/60 text-primary-600 dark:text-primary-400 rounded-full shadow-sm border border-primary-200/40 dark:border-primary-800/40">
          <fast-icon [icon]="sparklesIcon" className="w-4 h-4" />
        </div>
      }

      <div class="flex flex-col gap-1.5 min-w-0">
        <!-- Collapsible Autonomous Agent Execution Trace -->
        @if (message.role === 'Assistant' && traceSteps.length > 0) {
          <fast-trace
            [title]="traceTitle"
            [steps]="traceSteps"
            [expanded]="traceExpanded()"
            (expandedChange)="onTraceExpandedChange($event)"
            className="shadow-2xs"
          />
        }

        <!-- Interactive A2UI & Approval Action Card -->
        @if (message.role === 'Assistant' && message.actionCard) {
          <app-chat-action-card
            [card]="message.actionCard"
            (onIntakeSubmitted)="onIntakeSubmitted.emit($event)"
          />
        }

        <!-- Bubble Content -->
        <div
          class="px-4 py-3 rounded-2xl wrap-break-word"
          [attr.aria-busy]="isStreaming ? 'true' : null"
          [class.bg-primary-600]="message.role === 'User'"
          [class.text-white]="message.role === 'User'"
          [class.rounded-br-sm]="message.role === 'User'"
          [class.bg-white]="message.role === 'Assistant'"
          [class.dark:bg-slate-900]="message.role === 'Assistant'"
          [class.text-slate-800]="message.role === 'Assistant'"
          [class.dark:text-slate-100]="message.role === 'Assistant'"
          [class.border]="message.role === 'Assistant'"
          [class.border-slate-200]="message.role === 'Assistant'"
          [class.dark:border-slate-700]="message.role === 'Assistant'"
          [class.rounded-bl-sm]="message.role === 'Assistant'"
          [class.shadow-sm]="message.role === 'Assistant'"
        >
          @if (message.role === 'User') {
            <p class="text-[0.9rem] leading-relaxed whitespace-pre-wrap m-0">{{ message.content }}</p>
          } @else {
            <div
              class="prose-normora text-[0.9rem] leading-relaxed"
              [innerHTML]="sanitizer.render(message.content, !isStreaming)"
            ></div>
            @if (isStreaming) {
              <span
                aria-hidden="true"
                class="inline-block h-3.5 w-1.5 rounded-xs bg-primary-500 animate-pulse align-middle motion-reduce:animate-none"
              ></span>
            }
          }
        </div>

        <!-- Citations -->
        @if (message.role === 'Assistant' && message.citations.length > 0) {
          <div class="flex flex-col gap-2">
            <div class="flex flex-wrap items-center gap-1.5 px-1">
              <span class="text-[0.68rem] font-bold text-slate-400 tracking-widest uppercase mr-1">Sources</span>
              @for (cite of message.citations; track cite.documentChunkId || $index) {
                <fast-tooltip [content]="cite.fileName" placement="top">
                  <button
                    type="button"
                    class="inline-flex items-center gap-1.5 px-2.5 py-1 border rounded-full text-[0.72rem] font-medium max-w-44 cursor-pointer hover:border-primary-300 dark:hover:border-primary-700 hover:shadow-sm transition-all"
                    [class.bg-slate-50]="!cite.isOutdated"
                    [class.dark:bg-slate-950]="!cite.isOutdated"
                    [class.border-slate-200]="!cite.isOutdated"
                    [class.dark:border-slate-700]="!cite.isOutdated"
                    [class.text-slate-600]="!cite.isOutdated"
                    [class.dark:text-slate-300]="!cite.isOutdated"
                    [class.bg-amber-50]="cite.isOutdated"
                    [class.dark:bg-amber-950/50]="cite.isOutdated"
                    [class.border-amber-200]="cite.isOutdated"
                    [class.dark:border-amber-900]="cite.isOutdated"
                    [class.text-amber-700]="cite.isOutdated"
                    [class.dark:text-amber-400]="cite.isOutdated"
                    (click)="onPreviewCitation.emit(cite.documentChunkId)"
                  >
                    <fast-icon
                      [icon]="fileTextIcon"
                      className="w-3.5 h-3.5 shrink-0"
                      [class.text-slate-400]="!cite.isOutdated"
                      [class.text-amber-500]="cite.isOutdated"
                    />
                    <span class="truncate">{{ cite.fileName }}</span>
                    <span
                      class="font-bold flex-none"
                      [class.text-primary-600]="!cite.isOutdated"
                      [class.dark:text-primary-400]="!cite.isOutdated"
                      [class.text-amber-600]="cite.isOutdated"
                      [class.dark:text-amber-400]="cite.isOutdated"
                    >
                      {{ formatRelevanceScore(cite.score) }}
                    </span>
                  </button>
                </fast-tooltip>
              }
            </div>

            @if (hasOutdatedCitations()) {
              <fast-alert
                tone="warning"
                description="One or more source documents have been updated. This answer may be outdated."
              />
            }
          </div>
        }

        <!-- Rewritten Query Indicator -->
        @if (message.role === 'Assistant' && message.rewritten) {
          <div class="inline-flex items-center gap-1 text-[0.7rem] text-purple-600 dark:text-purple-400 px-1">
            <fast-icon [icon]="refreshIcon" className="w-3 h-3" />
            <span>Query rewritten for better retrieval</span>
          </div>
        }

        <!-- Footer: Timestamp + Non-Overlapping Assistant Action Bar -->
        <div
          class="flex items-center gap-2 px-1"
          [class.justify-end]="message.role === 'User'"
          [class.justify-between]="message.role === 'Assistant'"
        >
          <span class="text-[0.68rem] text-slate-400 dark:text-slate-500">
            {{ message.createdAt | date:'h:mm a' }}
          </span>

          @if (message.role === 'Assistant' && message.content && !isStreaming) {
            <div class="flex items-center gap-1">
              <fast-tooltip [content]="isSaved ? 'Unsave' : 'Save answer'" placement="top">
                <button
                  type="button"
                  class="flex items-center justify-center w-6 h-6 bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md transition-colors cursor-pointer"
                  [class.text-amber-500]="isSaved"
                  [class.border-amber-300]="isSaved"
                  [class.dark:border-amber-800]="isSaved"
                  [class.text-slate-400]="!isSaved"
                  [class.hover:text-amber-500]="!isSaved"
                  (click)="onToggleSave.emit(message.id)"
                  [attr.aria-label]="isSaved ? 'Unsave answer' : 'Save answer'"
                  [attr.aria-pressed]="isSaved"
                >
                  <fast-icon [icon]="bookmarkIcon" className="w-3.5 h-3.5" />
                </button>
              </fast-tooltip>

              <fast-tooltip content="Helpful" placement="top">
                <button
                  type="button"
                  class="flex items-center justify-center w-6 h-6 bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md transition-colors cursor-pointer"
                  [class.text-emerald-600]="message.feedback === 1"
                  [class.dark:text-emerald-400]="message.feedback === 1"
                  [class.border-emerald-300]="message.feedback === 1"
                  [class.dark:border-emerald-800]="message.feedback === 1"
                  [class.text-slate-400]="message.feedback !== 1"
                  [class.hover:text-emerald-500]="message.feedback !== 1"
                  (click)="onToggleFeedback.emit({ message, rating: 1 })"
                  aria-label="Mark helpful"
                  [attr.aria-pressed]="message.feedback === 1"
                >
                  <fast-icon [icon]="thumbsUpIcon" className="w-3.5 h-3.5" />
                </button>
              </fast-tooltip>

              <fast-tooltip content="Not helpful" placement="top">
                <button
                  type="button"
                  class="flex items-center justify-center w-6 h-6 bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md transition-colors cursor-pointer"
                  [class.text-rose-600]="message.feedback === 2"
                  [class.dark:text-rose-400]="message.feedback === 2"
                  [class.border-rose-300]="message.feedback === 2"
                  [class.dark:border-rose-800]="message.feedback === 2"
                  [class.text-slate-400]="message.feedback !== 2"
                  [class.hover:text-rose-500]="message.feedback !== 2"
                  (click)="onToggleFeedback.emit({ message, rating: 2 })"
                  aria-label="Mark not helpful"
                  [attr.aria-pressed]="message.feedback === 2"
                >
                  <fast-icon [icon]="thumbsDownIcon" className="w-3.5 h-3.5" />
                </button>
              </fast-tooltip>

              <fast-tooltip [content]="clipboard.copied() ? 'Copied!' : 'Copy'" placement="top">
                <button
                  type="button"
                  class="flex items-center justify-center w-6 h-6 bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md transition-colors cursor-pointer"
                  [class.text-emerald-600]="clipboard.copied()"
                  [class.dark:text-emerald-400]="clipboard.copied()"
                  [class.text-slate-400]="!clipboard.copied()"
                  [class.hover:text-slate-600]="!clipboard.copied()"
                  [class.dark:hover:text-slate-300]="!clipboard.copied()"
                  (click)="copyToClipboard()"
                  aria-label="Copy message"
                >
                  <fast-icon [icon]="clipboard.copied() ? checkIcon : copyIcon" className="w-3.5 h-3.5" />
                </button>
              </fast-tooltip>
            </div>
          }
        </div>
      </div>

      <!-- User Avatar -->
      @if (message.role === 'User') {
        <div class="flex items-center justify-center flex-none w-8 h-8 bg-primary-100 dark:bg-primary-950/60 text-primary-700 dark:text-primary-300 rounded-full border border-primary-200/40 dark:border-primary-800/40">
          <fast-icon [icon]="userIcon" className="w-4 h-4" />
        </div>
      }
    </div>
  `
})
export class ChatMessageBubbleComponent implements OnChanges {
  public readonly sanitizer = inject(MarkdownSanitizerService);

  protected readonly sparklesIcon = Sparkles;
  protected readonly checkIcon = Check;
  protected readonly bookmarkIcon = Bookmark;
  protected readonly thumbsUpIcon = ThumbsUp;
  protected readonly thumbsDownIcon = ThumbsDown;
  protected readonly copyIcon = Copy;
  protected readonly fileTextIcon = FileText;
  protected readonly refreshIcon = RefreshCw;
  protected readonly userIcon = User;

  protected readonly formatRelevanceScore = formatRelevanceScore;

  @Input({ required: true }) message!: MessageDto;
  @Input() isSaved = false;
  @Input() isStreaming = false;

  @Output() onToggleSave = new EventEmitter<string>();
  @Output() onToggleFeedback = new EventEmitter<{ message: MessageDto; rating: 1 | 2 }>();
  @Output() onPreviewCitation = new EventEmitter<string>();
  @Output() onIntakeSubmitted = new EventEmitter<{ actionTarget: string; values: Record<string, unknown> }>();

  readonly clipboard = createClipboard({ timeoutMs: 2000 });
  readonly traceExpanded = signal(false);

  traceSteps: readonly TraceStep[] = [];
  traceTitle = 'Agent Execution Trace';
  private userToggledTrace = false;

  ngOnChanges(): void {
    const tools = this.message?.tools ?? [];
    this.traceSteps = tools.map((tool, index) => {
      const label = tool.label || this.getToolLabel(tool.toolName);
      const status: TraceStep['status'] =
        tool.status === 'running' ? 'running' : tool.status === 'completed' ? 'success' : 'error';
      return {
        id: tool.toolCallId || `tool-${index}`,
        title: label,
        status,
        detail:
          tool.status === 'running'
            ? undefined
            : tool.summary && tool.summary !== label
              ? tool.summary
              : tool.status === 'failed'
                ? 'Tool execution failed'
                : undefined,
      };
    });

    const hasRunning = tools.some(t => t.status === 'running');
    this.traceTitle = hasRunning ? 'Running agent tools...' : 'Agent Execution Trace';

    if (hasRunning) {
      this.traceExpanded.set(true);
      this.userToggledTrace = false;
    } else if (!this.userToggledTrace && this.message?.content && !this.isStreaming) {
      this.traceExpanded.set(false);
    }
  }

  onTraceExpandedChange(expanded: boolean): void {
    this.userToggledTrace = true;
    this.traceExpanded.set(expanded);
  }

  copyToClipboard(): void {
    if (!this.message.content) return;
    void this.clipboard.copy(this.message.content);
  }

  hasOutdatedCitations(): boolean {
    return this.message.citations?.some(c => c.isOutdated) ?? false;
  }

  getToolLabel(toolName: string): string {
    return TOOL_LABELS[toolName] || toolName.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
  }
}
