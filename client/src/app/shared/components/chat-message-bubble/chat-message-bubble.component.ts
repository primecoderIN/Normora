import { Component, EventEmitter, Input, Output, inject } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { FastAlertComponent, FastTooltipComponent } from '@primecoderin/fast-ui-angular';
import { createClipboard } from '@primecoderin/fast-ui-angular/signals';
import { MessageDto, ActionCardDto, ConversationService } from '@core/services/conversation.service';
import { MarkdownSanitizerService } from '@core/services/markdown-sanitizer.service';
import { WorkspaceRouteService } from '@core/services/workspace-route.service';
import { CopilotService } from '@core/services/copilot.service';
import { ExpenseSimulatorCardComponent } from '../a2ui/expense-simulator-card.component';
import { HrEscalationCardComponent } from '../a2ui/hr-escalation-card.component';
import { IntakeFormCardComponent } from '../a2ui/intake-form-card.component';

/**
 * Component responsible solely for presenting an individual chat message bubble (User or Assistant),
 * its citations, outdated warnings, copy action, bookmark toggle, and feedback rating.
 * Reusable across full-screen conversations and omnipresent Copilot drawer.
 */
@Component({
  selector: 'app-chat-message-bubble',
  standalone: true,
  imports: [
    CommonModule,
    FastAlertComponent,
    FastTooltipComponent,
    DatePipe,
    ExpenseSimulatorCardComponent,
    HrEscalationCardComponent,
    IntakeFormCardComponent
  ],
  template: `
    <div
      class="flex items-end gap-2.5 max-w-[85%] md:max-w-[75%] msg-enter"
      [class.self-end]="message.role === 'User'"
      [class.flex-row-reverse]="message.role === 'User'"
      [class.self-start]="message.role === 'Assistant'"
    >
      <!-- Assistant Avatar -->
      @if (message.role === 'Assistant') {
        <div class="flex items-center justify-center flex-none w-8 h-8 bg-linear-to-br from-primary-50 to-purple-50 text-primary-600 rounded-full text-base shadow-sm">
          <i class="pi pi-sparkles"></i>
        </div>
      }

      <div class="flex flex-col gap-1.5 min-w-0">
        <!-- Autonomous Agent Tool Chips -->
        @if (message.role === 'Assistant' && message.tools && message.tools.length > 0) {
          <div class="flex flex-wrap gap-1.5 px-1">
            @for (tool of message.tools; track tool.toolCallId) {
              <div
                class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border shadow-2xs transition-all"
                [class.bg-primary-50]="tool.status === 'running'"
                [class.dark:bg-primary-950/40]="tool.status === 'running'"
                [class.text-primary-700]="tool.status === 'running'"
                [class.dark:text-primary-300]="tool.status === 'running'"
                [class.border-primary-200]="tool.status === 'running'"
                [class.dark:border-primary-800]="tool.status === 'running'"
                [class.bg-emerald-50]="tool.status === 'completed'"
                [class.dark:bg-emerald-950/30]="tool.status === 'completed'"
                [class.text-emerald-700]="tool.status === 'completed'"
                [class.dark:text-emerald-300]="tool.status === 'completed'"
                [class.border-emerald-200]="tool.status === 'completed'"
                [class.dark:border-emerald-800]="tool.status === 'completed'"
                [class.bg-amber-50]="tool.status === 'failed'"
                [class.dark:bg-amber-950/30]="tool.status === 'failed'"
                [class.text-amber-700]="tool.status === 'failed'"
                [class.dark:text-amber-300]="tool.status === 'failed'"
                [class.border-amber-200]="tool.status === 'failed'"
                [class.dark:border-amber-800]="tool.status === 'failed'"
              >
                @if (tool.status === 'running') {
                  <i class="pi pi-spin pi-spinner text-xs text-primary-500"></i>
                  <span>{{ tool.label || getToolLabel(tool.toolName) }}...</span>
                } @else if (tool.status === 'completed') {
                  <i class="pi pi-check text-xs text-emerald-500"></i>
                  <span>{{ tool.summary || getToolLabel(tool.toolName) }}</span>
                } @else {
                  <i class="pi pi-exclamation-triangle text-xs text-amber-500"></i>
                  <span>{{ tool.summary || 'Tool execution failed' }}</span>
                }
              </div>
            }
          </div>
        }

        <!-- Interactive A2UI Action Card -->
        @if (message.role === 'Assistant' && message.actionCard && !message.actionCard.isDismissed) {
          @if (message.actionCard.actionType === 'policy_limit_card' || message.actionCard.cardType === 'policy_limit_card') {
            <app-expense-simulator-card [card]="message.actionCard" />
          } @else if (message.actionCard.actionType === 'hr_escalation_card' || message.actionCard.cardType === 'hr_escalation_card') {
            <app-hr-escalation-card [card]="message.actionCard" />
          } @else if (message.actionCard.actionType === 'intake_form_card') {
            <app-intake-form-card [card]="message.actionCard" />
          } @else {
            <div class="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-sm space-y-2.5">
              <div class="flex items-center justify-between gap-2">
                <div class="flex items-center gap-2 min-w-0">
                  <div class="flex items-center justify-center w-6 h-6 rounded-lg bg-primary-100 dark:bg-primary-950/60 text-primary-600 dark:text-primary-400 shrink-0">
                    <i class="pi pi-bolt text-xs"></i>
                  </div>
                  <span class="text-xs font-bold text-slate-900 dark:text-white truncate">{{ message.actionCard.title }}</span>
                </div>
                <span class="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-primary-50 dark:bg-primary-950/40 text-primary-600 dark:text-primary-400 border border-primary-200/60 dark:border-primary-800/60 shrink-0">
                  Action Card
                </span>
              </div>

              <p class="text-xs text-slate-600 dark:text-slate-300 m-0 leading-relaxed">{{ message.actionCard.description }}</p>

              @if (getParamEntries(message.actionCard.parameters).length > 0) {
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                  @for (param of getParamEntries(message.actionCard.parameters); track param.key) {
                    <div class="p-2 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-100 dark:border-slate-800 text-xs">
                      <span class="text-slate-400 dark:text-slate-500 block font-medium truncate">{{ param.key }}</span>
                      <span class="text-slate-800 dark:text-slate-200 font-bold break-all">{{ param.value }}</span>
                    </div>
                  }
                </div>
              }

              <div class="flex items-center gap-2 pt-1.5 border-t border-slate-100 dark:border-slate-800">
                @if (message.actionCard.isConfirmed) {
                  <div class="flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                    <i class="pi pi-check-circle text-sm"></i>
                    <span>Action Confirmed & Executed</span>
                  </div>
                } @else if (message.actionCard.isDismissed) {
                  <div class="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                    <i class="pi pi-times-circle text-sm"></i>
                    <span>Action Dismissed</span>
                  </div>
                } @else {
                  @if (message.actionCard.confirmButtonText) {
                    <button
                      type="button"
                      [disabled]="message.actionCard.isExecuting"
                      (click)="confirmAction(message.actionCard)"
                      class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-primary-600 hover:bg-primary-500 text-white transition-all cursor-pointer shadow-2xs disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      @if (message.actionCard.isExecuting) {
                        <i class="pi pi-spin pi-spinner text-xs"></i>
                      }
                      <span>{{ message.actionCard.confirmButtonText }}</span>
                    </button>
                  }
                  @if (message.actionCard.cancelButtonText) {
                    <button
                      type="button"
                      [disabled]="message.actionCard.isExecuting"
                      (click)="dismissAction(message.actionCard)"
                      class="px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {{ message.actionCard.cancelButtonText }}
                    </button>
                  }
                  @if (message.actionCard.executionError) {
                    <span class="text-xs text-red-500 dark:text-red-400 font-medium">
                      {{ message.actionCard.executionError }}
                    </span>
                  }
                }
              </div>
            </div>
          }
        }

        <!-- Bubble Content -->
        <div
          class="group relative px-4 py-3 rounded-2xl wrap-break-word"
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
            <div class="prose-normora text-[0.9rem] leading-relaxed" [innerHTML]="sanitizer.render(message.content)"></div>
          }

          <!-- Action buttons for assistant messages -->
          @if (message.role === 'Assistant' && message.content) {
            <div class="absolute top-2 right-2 flex items-center gap-1 opacity-100 md:opacity-0 md:group-hover:opacity-100 focus-within:opacity-100 transition-all">
              <!-- Bookmark button -->
              <fast-tooltip [content]="isSaved ? 'Unsave' : 'Save answer'" placement="top">
                <button
                  type="button"
                  class="flex items-center justify-center w-7 h-7 bg-slate-50 dark:bg-slate-950 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-slate-400 hover:text-amber-500 transition-all cursor-pointer"
                  (click)="onToggleSave.emit(message.id)"
                  [attr.aria-label]="isSaved ? 'Unsave answer' : 'Save answer'"
                >
                  <i
                    class="text-base pi"
                    [class.pi-bookmark-fill]="isSaved"
                    [class.text-amber-500]="isSaved"
                    [class.pi-bookmark]="!isSaved"
                  ></i>
                </button>
              </fast-tooltip>

              <!-- Helpful Feedback button -->
              <fast-tooltip content="Helpful" placement="top">
                <button
                  type="button"
                  class="flex items-center justify-center w-7 h-7 bg-slate-50 dark:bg-slate-950 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-slate-400 hover:text-green-500 transition-all cursor-pointer"
                  (click)="onToggleFeedback.emit({ message, rating: 1 })"
                  aria-label="Mark helpful"
                >
                  <i
                    class="text-base pi"
                    [class.pi-thumbs-up-fill]="message.feedback === 1"
                    [class.text-green-500]="message.feedback === 1"
                    [class.pi-thumbs-up]="message.feedback !== 1"
                  ></i>
                </button>
              </fast-tooltip>

              <!-- Not Helpful Feedback button -->
              <fast-tooltip content="Not helpful" placement="top">
                <button
                  type="button"
                  class="flex items-center justify-center w-7 h-7 bg-slate-50 dark:bg-slate-950 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-slate-400 hover:text-red-500 transition-all cursor-pointer"
                  (click)="onToggleFeedback.emit({ message, rating: 2 })"
                  aria-label="Mark not helpful"
                >
                  <i
                    class="text-base pi"
                    [class.pi-thumbs-down-fill]="message.feedback === 2"
                    [class.text-red-500]="message.feedback === 2"
                    [class.pi-thumbs-down]="message.feedback !== 2"
                  ></i>
                </button>
              </fast-tooltip>

              <!-- Copy button -->
              <fast-tooltip [content]="clipboard.copied() ? 'Copied!' : 'Copy'" placement="top">
                <button
                  type="button"
                  class="flex items-center justify-center w-7 h-7 bg-slate-50 dark:bg-slate-950 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-all cursor-pointer"
                  (click)="copyToClipboard()"
                  aria-label="Copy message"
                >
                  <i
                    class="pi text-base"
                    [class.pi-check]="clipboard.copied()"
                    [class.text-green-600]="clipboard.copied()"
                    [class.pi-copy]="!clipboard.copied()"
                  ></i>
                </button>
              </fast-tooltip>
            </div>
          }
        </div>

        <!-- Citations -->
        @if (message.role === 'Assistant' && message.citations.length > 0) {
          <div class="flex flex-col gap-2">
            <div class="flex flex-wrap items-center gap-1.5 px-1">
              <span class="text-[0.68rem] font-bold text-slate-400 tracking-widest uppercase mr-1">Sources</span>
              @for (cite of message.citations; track cite.documentId + cite.fileName) {
                <fast-tooltip [content]="cite.fileName" placement="top">
                  <div
                    class="inline-flex items-center gap-1.5 px-2.5 py-1 border rounded-full text-[0.72rem] font-medium max-w-40 cursor-pointer hover:border-primary-300 hover:shadow-sm transition-all"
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
                    [class.dark:text-amber-500]="cite.isOutdated"
                    (click)="onPreviewCitation.emit(cite.documentChunkId)"
                  >
                    <i
                      class="pi pi-file-pdf text-base flex-none"
                      [class.text-slate-400]="!cite.isOutdated"
                      [class.text-amber-500]="cite.isOutdated"
                    ></i>
                    <span class="truncate">{{ cite.fileName }}</span>
                    <span
                      class="font-bold flex-none"
                      [class.text-primary-600]="!cite.isOutdated"
                      [class.text-amber-600]="cite.isOutdated"
                    >
                      {{ formatScore(cite.score) }}
                    </span>
                  </div>
                </fast-tooltip>
              }
            </div>

            <!-- Outdated Version Warning -->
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
            <i class="pi pi-refresh text-base"></i>
            <span>Query rewritten for better retrieval</span>
          </div>
        }

        <!-- Timestamp -->
        <span
          class="text-[0.68rem] text-slate-400 px-1"
          [class.text-right]="message.role === 'User'"
        >
          {{ message.createdAt | date:'h:mm a' }}
        </span>
      </div>

      <!-- User Avatar -->
      @if (message.role === 'User') {
        <div class="flex items-center justify-center flex-none w-8 h-8 bg-primary-100 text-primary-700 rounded-full text-base">
          <i class="pi pi-user"></i>
        </div>
      }
    </div>
  `
})
export class ChatMessageBubbleComponent {
  public sanitizer = inject(MarkdownSanitizerService);
  private conversationService = inject(ConversationService);
  private workspaceRouteService = inject(WorkspaceRouteService);
  private copilotService = inject(CopilotService);

  @Input({ required: true }) message!: MessageDto;
  @Input() isSaved = false;

  @Output() onToggleSave = new EventEmitter<string>();
  @Output() onToggleFeedback = new EventEmitter<{ message: MessageDto; rating: 1 | 2 }>();
  @Output() onPreviewCitation = new EventEmitter<string>();

  readonly clipboard = createClipboard({ timeoutMs: 2000 });

  copyToClipboard(): void {
    if (!this.message.content) return;
    void this.clipboard.copy(this.message.content);
  }

  hasOutdatedCitations(): boolean {
    return this.message.citations?.some(c => c.isOutdated) ?? false;
  }

  formatScore(score: number): string {
    return `${Math.round(score * 100)}%`;
  }

  getToolLabel(toolName: string): string {
    const labels: Record<string, string> = {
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
      user_get_profile: 'Retrieving User Profile'
    };

    return labels[toolName] || toolName.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
  }

  getParamEntries(params?: Record<string, string>): { key: string; value: string }[] {
    if (!params) return [];
    return Object.entries(params).map(([key, value]) => ({ key, value }));
  }

  confirmAction(card: ActionCardDto): void {
    if (card.approvalId) {
      card.isExecuting = true;
      card.executionError = undefined;
      this.conversationService.confirmApproval(card.approvalId).subscribe({
        next: (res) => {
          card.isExecuting = false;
          if (res.success) {
            card.isConfirmed = true;
            this.handleActuationTriggers(card);
          } else {
            card.executionError = res.message || 'Execution failed.';
          }
        },
        error: (err) => {
          card.isExecuting = false;
          card.executionError = err?.error?.message || 'Authorization failed.';
        }
      });
    } else {
      card.isConfirmed = true;
      this.handleActuationTriggers(card);
    }
  }

  private handleActuationTriggers(card: ActionCardDto): void {
    const route = card.parameters?.['route'] || card.parameters?.['shareUrl'];
    if (route) {
      this.workspaceRouteService.resolveAndNavigate(route);
    } else if (card.parameters && card.parameters['modal']) {
      this.copilotService.triggerModal(card.parameters['modal']);
    }
  }

  dismissAction(card: ActionCardDto): void {
    if (card.approvalId) {
      card.isExecuting = true;
      this.conversationService.dismissApproval(card.approvalId).subscribe({
        next: () => {
          card.isExecuting = false;
          card.isDismissed = true;
        },
        error: () => {
          card.isExecuting = false;
          card.isDismissed = true;
        }
      });
    } else {
      card.isDismissed = true;
    }
  }
}
