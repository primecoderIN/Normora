import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  input,
  linkedSignal,
  output,
  signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FastButtonComponent, FastIconComponent, FastTagComponent } from '@primecoderin/fast-ui-angular';
import { CheckCircle2, Loader2, XCircle, Zap } from 'lucide';
import { ActionCardDto, ConversationService } from '@core/services/conversation.service';
import { WorkspaceRouteService } from '@core/services/workspace-route.service';
import { CopilotService } from '@core/services/copilot.service';
import { RealtimeStateService } from '@core/services/realtime-state.service';
import { ApiMessages } from '@core/constants/api-messages';
import { ExpenseSimulatorCardComponent } from '../a2ui/expense-simulator-card.component';
import { HrEscalationCardComponent } from '../a2ui/hr-escalation-card.component';
import { IntakeFormCardComponent } from '../a2ui/intake-form-card.component';

/**
 * Renders interactive A2UI cards (Expense Simulator, HR Escalation, Intake Form)
 * and generic human-in-the-loop approval cards cleanly separated from ChatMessageBubbleComponent.
 */
@Component({
  selector: 'app-chat-action-card',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    FastButtonComponent,
    FastIconComponent,
    FastTagComponent,
    ExpenseSimulatorCardComponent,
    HrEscalationCardComponent,
    IntakeFormCardComponent,
  ],
  template: `
    @if (!isDismissed()) {
      @if (resolvedKind() === 'policy_limit_card') {
        <app-expense-simulator-card [card]="card()" />
      } @else if (resolvedKind() === 'hr_escalation_card') {
        <app-hr-escalation-card [card]="card()" />
      } @else if (resolvedKind() === 'intake_form_card') {
        <app-intake-form-card
          [card]="card()"
          (submitted)="onIntakeSubmitted.emit($event)"
          (dismissed)="isDismissed.set(true)"
        />
      } @else {
        <div class="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-sm space-y-2.5">
          <div class="flex items-center justify-between gap-2">
            <div class="flex items-center gap-2 min-w-0">
              <div class="flex items-center justify-center w-6 h-6 rounded-lg bg-primary-100 dark:bg-primary-950/60 text-primary-600 dark:text-primary-400 shrink-0">
                <fast-icon [icon]="zapIcon" className="w-3.5 h-3.5" />
              </div>
              <span class="text-xs font-bold text-slate-900 dark:text-white truncate">{{ card().title }}</span>
            </div>
            <fast-tag tone="brand" size="small">Action Card</fast-tag>
          </div>

          <p class="text-xs text-slate-600 dark:text-slate-300 m-0 leading-relaxed">{{ card().description }}</p>

          @if (paramEntries().length > 0) {
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
              @for (param of paramEntries(); track param.key) {
                <div class="p-2 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-100 dark:border-slate-800 text-xs">
                  <span class="text-slate-400 dark:text-slate-500 block font-medium truncate">{{ param.key }}</span>
                  <span class="text-slate-800 dark:text-slate-200 font-bold break-all">{{ param.value }}</span>
                </div>
              }
            </div>
          }

          <div class="flex flex-wrap items-center gap-2 pt-1.5 border-t border-slate-100 dark:border-slate-800">
            @if (isConfirmed()) {
              <div class="flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                <fast-icon [icon]="checkCircleIcon" className="w-3.5 h-3.5" />
                <span>Action Confirmed &amp; Executed</span>
              </div>
            } @else {
              @if (card().confirmButtonText) {
                <fast-button
                  variant="primary"
                  size="small"
                  [isLoading]="isExecuting()"
                  [disabled]="isExecuting()"
                  (clicked)="confirmAction()"
                >
                  {{ card().confirmButtonText }}
                </fast-button>
              }
              @if (card().cancelButtonText) {
                <fast-button
                  variant="subtle"
                  size="small"
                  [disabled]="isExecuting()"
                  (clicked)="dismissAction()"
                >
                  {{ card().cancelButtonText }}
                </fast-button>
              }
              @if (executionError()) {
                <span class="text-xs text-red-500 dark:text-red-400 font-medium">
                  {{ executionError() }}
                </span>
              }
            }
          </div>
        </div>
      }
    } @else {
      <div class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400">
        <fast-icon [icon]="xCircleIcon" className="w-3.5 h-3.5" />
        <span>Action dismissed</span>
      </div>
    }
  `
})
export class ChatActionCardComponent {
  private readonly conversationService = inject(ConversationService);
  private readonly workspaceRouteService = inject(WorkspaceRouteService);
  private readonly copilotService = inject(CopilotService);
  private readonly realtimeStateService = inject(RealtimeStateService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly zapIcon = Zap;
  protected readonly checkCircleIcon = CheckCircle2;
  protected readonly xCircleIcon = XCircle;
  protected readonly loaderIcon = Loader2;

  readonly card = input.required<ActionCardDto>();
  readonly onIntakeSubmitted = output<{ actionTarget: string; values: Record<string, unknown> }>();

  readonly isConfirmed = linkedSignal(() => Boolean(this.card().isConfirmed));
  readonly isDismissed = linkedSignal(() => Boolean(this.card().isDismissed));
  readonly isExecuting = signal(false);
  readonly executionError = signal<string | null>(null);

  readonly resolvedKind = computed(() => {
    const c = this.card();
    const type = c.cardType || c.actionType;
    if (type === 'policy_limit_card' || c.actionType === 'policy_limit_card') return 'policy_limit_card';
    if (type === 'hr_escalation_card' || c.actionType === 'hr_escalation_card') return 'hr_escalation_card';
    if (type === 'intake_form_card' || c.actionType === 'intake_form_card') return 'intake_form_card';
    return 'generic';
  });

  readonly paramEntries = computed(() => {
    const params = this.card().parameters;
    if (!params) return [];
    return Object.entries(params).map(([key, value]) => ({ key, value }));
  });

  confirmAction(): void {
    const currentCard = this.card();
    if (!currentCard.approvalId) {
      this.isConfirmed.set(true);
      this.handleActuationTriggers(currentCard);
      return;
    }

    this.isExecuting.set(true);
    this.executionError.set(null);

    this.conversationService
      .confirmApproval(currentCard.approvalId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          this.isExecuting.set(false);
          if (res.success) {
            this.isConfirmed.set(true);
            if (res.data?.changedData) {
              this.realtimeStateService.notifyDataChanged();
            }
            this.handleActuationTriggers(currentCard);
          } else {
            this.executionError.set(res.message || ApiMessages.ActionExecutionFailed);
          }
        },
        error: (err) => {
          this.isExecuting.set(false);
          this.executionError.set(err?.error?.message || ApiMessages.ActionAuthorizationFailed);
        },
      });
  }

  dismissAction(): void {
    const currentCard = this.card();
    if (!currentCard.approvalId) {
      this.isDismissed.set(true);
      return;
    }

    this.isExecuting.set(true);
    this.conversationService
      .dismissApproval(currentCard.approvalId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.isExecuting.set(false);
          this.isDismissed.set(true);
        },
        error: () => {
          this.isExecuting.set(false);
          this.isDismissed.set(true);
        },
      });
  }

  private handleActuationTriggers(card: ActionCardDto): void {
    const route = card.parameters?.['route'] || card.parameters?.['shareUrl'];
    if (route) {
      this.workspaceRouteService.resolveAndNavigate(route);
    } else if (card.parameters?.['modal']) {
      this.copilotService.triggerModal(card.parameters['modal']);
    }
  }
}
