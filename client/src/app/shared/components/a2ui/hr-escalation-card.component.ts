import { Component, computed, input } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  DescriptionListItem,
  FastButtonComponent,
  FastDescriptionListComponent,
  FastIconComponent,
  FastStatusBadgeComponent,
  FastStepperComponent,
  StepperStep,
} from '@primecoderin/fast-ui-angular';
import { createClipboard } from '@primecoderin/fast-ui-angular/signals';
import { Check, CircleCheck, Copy, Shield } from 'lucide';
import { ActionCardDto } from '@core/services/conversation.service';

/**
 * Interactive A2UI HR Escalation Stepper Card.
 * Displays live end-to-end escalation lifecycle tracking across Dispatched, Review, and Resolution
 * stages directly inside the chat message feed.
 */
@Component({
  selector: 'app-hr-escalation-card',
  standalone: true,
  imports: [
    CommonModule,
    FastButtonComponent,
    FastDescriptionListComponent,
    FastIconComponent,
    FastStatusBadgeComponent,
    FastStepperComponent,
  ],
  template: `
    <div class="p-3.5 rounded-2xl bg-white dark:bg-slate-800/95 border border-slate-200 dark:border-slate-700 max-w-[95%] shadow-sm space-y-3">
      <!-- Card Header -->
      <div class="flex items-center justify-between gap-2">
        <div class="flex items-center gap-2 min-w-0">
          <div class="flex items-center justify-center w-6 h-6 rounded-lg bg-indigo-100 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 shrink-0">
            <fast-icon [icon]="shieldIcon" className="w-3.5 h-3.5" />
          </div>
          <div class="min-w-0">
            <h4 class="text-xs font-bold text-slate-900 dark:text-white m-0 truncate leading-tight">
              {{ card().title || 'HR Administration Escalation' }}
            </h4>
            <span class="text-[10px] text-slate-500 dark:text-slate-400">Reference: #HR-{{ referenceId() }}</span>
          </div>
        </div>
        <fast-status-badge
          size="small"
          [tone]="isUrgent() ? 'error' : 'info'"
          [label]="urgencyLevel()"
          [dot]="true"
        />
      </div>

      <!-- Live Lifecycle Stepper -->
      <div class="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-800 space-y-2">
        <span class="block text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">
          Resolution Lifecycle
        </span>
        <fast-stepper
          [steps]="escalationSteps"
          [activeStep]="card().isConfirmed ? 2 : 1"
          orientation="horizontal"
          aria-label="HR escalation resolution lifecycle"
        />
      </div>

      <!-- Escalation Summary Metadata -->
      @if (descriptionItems().length > 0) {
        <fast-description-list
          [items]="descriptionItems()"
          [columns]="2"
          orientation="stacked"
          [divided]="false"
        />
      }

      <!-- Interactive Actions -->
      <div class="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-700/60">
        <fast-button
          variant="outline"
          size="small"
          [icon]="clipboard.copied() ? checkIcon : copyIcon"
          (clicked)="copyTicketId()"
        >
          {{ clipboard.copied() ? 'ID Copied!' : 'Copy Ticket #HR-' + referenceId() }}
        </fast-button>

        @if (card().isConfirmed) {
          <span class="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
            <fast-icon [icon]="circleCheckIcon" className="w-3.5 h-3.5" />
            Escalation Acknowledged
          </span>
        } @else {
          <fast-button
            variant="primary"
            size="small"
            (clicked)="card().isConfirmed = true"
          >
            Acknowledge Escalation
          </fast-button>
        }
      </div>
    </div>
  `
})
export class HrEscalationCardComponent {
  readonly card = input.required<ActionCardDto>();

  protected readonly shieldIcon = Shield;
  protected readonly copyIcon = Copy;
  protected readonly checkIcon = Check;
  protected readonly circleCheckIcon = CircleCheck;

  readonly clipboard = createClipboard();

  readonly escalationSteps: readonly StepperStep[] = [
    { id: 'dispatched', label: 'Dispatched', description: 'Just now' },
    { id: 'review', label: 'Under Review', description: 'People Ops' },
    { id: 'resolved', label: 'Resolution', description: '< 1 business day' },
  ];

  readonly referenceId = computed(() => {
    const raw = this.card().parameters['Inquiry Subject'] || 'HR';
    let hash = 0;
    for (let i = 0; i < raw.length; i++) {
      hash = (hash << 5) - hash + raw.charCodeAt(i);
      hash |= 0;
    }
    return Math.abs(hash % 9000 + 1000).toString();
  });

  readonly urgencyLevel = computed(() => {
    return this.card().parameters['Urgency Level'] || 'Normal';
  });

  readonly isUrgent = computed(() => {
    return this.urgencyLevel().toLowerCase().includes('urgent') || this.urgencyLevel().toLowerCase().includes('high');
  });

  readonly descriptionItems = computed<readonly DescriptionListItem[]>(() => {
    const params = this.card().parameters;
    if (!params) return [];
    return Object.entries(params)
      .filter(([key]) => key !== 'Dispatch Status')
      .map(([term, value]) => ({ term, description: value }));
  });

  copyTicketId(): void {
    const text = `HR Escalation Ticket #HR-${this.referenceId()}:
Inquiry: ${this.card().parameters['Inquiry Subject'] || 'General inquiry'}
Urgency: ${this.urgencyLevel()}
Category: ${this.card().parameters['Department Category'] || 'General'}
Status: Under Review (People Ops Administration)`;

    void this.clipboard.copy(text);
  }
}
