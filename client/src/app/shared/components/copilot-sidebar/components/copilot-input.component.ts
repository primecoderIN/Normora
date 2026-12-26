import { ChangeDetectionStrategy, Component, input, output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { FastButtonComponent, FastKbdComponent } from '@primecoderin/fast-ui-angular';
import { ArrowUp } from 'lucide';

@Component({
  selector: 'app-copilot-input',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, FormsModule, FastButtonComponent, FastKbdComponent],
  template: `
    <div class="p-3 border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 shrink-0">
      <form (ngSubmit)="handleSend()" class="flex flex-col gap-2">
        <div class="relative flex items-center rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 focus-within:border-primary-500 focus-within:ring-2 focus-within:ring-primary-500/20 transition-all">
          <textarea
            [ngModel]="userInput()"
            (ngModelChange)="userInput.set($event)"
            name="copilotInput"
            rows="2"
            maxlength="4000"
            aria-label="Ask Normora Copilot"
            (keydown.enter)="handleKeyDown($event)"
            placeholder="Ask anything about company policies..."
            [disabled]="isSending()"
            class="w-full px-3.5 py-2.5 pr-12 text-xs bg-transparent text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 resize-none border-none! outline-none! shadow-none! custom-scrollbar"
          ></textarea>

          <div class="absolute right-2 bottom-2">
            <fast-button
              type="submit"
              variant="primary"
              size="small"
              [iconOnly]="true"
              [icon]="arrowUpIcon"
              [isLoading]="isSending()"
              [disabled]="!userInput().trim() || isSending()"
              aria-label="Send query"
            />
          </div>
        </div>

        <div class="flex items-center justify-between px-1 text-[10px] text-slate-400">
          <span class="flex items-center gap-1">
            <fast-kbd [keys]="['Enter']" />
            <span>send ·</span>
            <fast-kbd [keys]="['Shift', 'Enter']" />
            <span>newline</span>
          </span>
          <span class="flex items-center gap-1">
            <fast-kbd [keys]="['Esc']" />
            <span>close</span>
          </span>
        </div>
      </form>
    </div>
  `
})
export class CopilotInputComponent {
  protected readonly arrowUpIcon = ArrowUp;

  isSending = input<boolean>(false);
  onSubmitPrompt = output<string>();

  userInput = signal('');

  handleKeyDown(event: Event): void {
    const keyboardEvent = event as KeyboardEvent;
    if (keyboardEvent.key === 'Enter' && !keyboardEvent.shiftKey) {
      keyboardEvent.preventDefault();
      this.handleSend();
    }
  }

  handleSend(): void {
    const text = this.userInput().trim();
    if (!text || this.isSending()) return;
    this.onSubmitPrompt.emit(text);
    this.userInput.set('');
  }
}
