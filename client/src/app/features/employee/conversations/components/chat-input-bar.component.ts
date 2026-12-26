import { ChangeDetectionStrategy, Component, ElementRef, EventEmitter, Input, Output, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  FastButtonComponent,
  FastKbdComponent,
  FastTooltipComponent,
} from '@primecoderin/fast-ui-angular';
import { Paperclip, Send } from 'lucide';

/**
 * Chat input bar handling textarea auto-resizing, keyboard shortcuts,
 * admin-gated file attachment trigger, and message submission dispatching.
 */
@Component({
  selector: 'app-chat-input-bar',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    FormsModule,
    FastButtonComponent,
    FastKbdComponent,
    FastTooltipComponent,
  ],
  template: `
    <div class="p-3.5 md:p-4 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-700 flex-none">
      <form
        class="flex items-end gap-2.5 p-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl transition-all focus-within:border-primary-300 dark:focus-within:border-primary-500 focus-within:ring-2 focus-within:ring-primary-500/20 shadow-xs"
        (ngSubmit)="onSubmit()"
      >
        @if (canAttach) {
          <fast-tooltip content="Upload knowledge document" placement="top">
            <fast-button
              variant="subtle"
              size="small"
              [iconOnly]="true"
              [icon]="paperclipIcon"
              [disabled]="isSending"
              aria-label="Upload knowledge document"
              (clicked)="onAttachFile.emit()"
            />
          </fast-tooltip>
        }

        <textarea
          #textareaEl
          class="flex-1 bg-transparent border-none! outline-none! focus:outline-none! focus:border-transparent! focus:ring-0! resize-none px-1.5 py-1.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 font-sans leading-relaxed max-h-32 custom-scrollbar disabled:opacity-50"
          [(ngModel)]="question"
          name="question"
          rows="1"
          maxlength="4000"
          placeholder="Ask a question..."
          [disabled]="isSending"
          (keydown)="onKeydown($event)"
          (input)="autoResize()"
          aria-label="Your message"
        ></textarea>

        <fast-button
          type="submit"
          variant="primary"
          size="small"
          [iconOnly]="true"
          [icon]="sendIcon"
          [isLoading]="isSending"
          [disabled]="!question.trim() || isSending"
          aria-label="Send message"
        />
      </form>

      <div class="flex items-center justify-center gap-1.5 text-[11px] text-slate-400 mt-1.5">
        <span>Press</span>
        <fast-kbd [keys]="['Enter']" />
        <span>to send ·</span>
        <fast-kbd [keys]="['Shift', 'Enter']" />
        <span>for new line</span>
      </div>
    </div>
  `
})
export class ChatInputBarComponent {
  protected readonly paperclipIcon = Paperclip;
  protected readonly sendIcon = Send;

  @Input() isSending = false;
  @Input() canAttach = false;

  @Output() onSendMessage = new EventEmitter<string>();
  @Output() onAttachFile = new EventEmitter<void>();

  @ViewChild('textareaEl') private textareaEl?: ElementRef<HTMLTextAreaElement>;

  question = '';

  setValue(text: string): void {
    this.question = text;
    this.focus();
    setTimeout(() => this.autoResize());
  }

  focus(): void {
    this.textareaEl?.nativeElement?.focus();
  }

  onSubmit(): void {
    const text = this.question.trim();
    if (text && !this.isSending) {
      this.onSendMessage.emit(text);
      this.question = '';
      this.resetTextareaHeight();
    }
  }

  onKeydown(event: KeyboardEvent): void {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      this.onSubmit();
    }
  }

  autoResize(): void {
    const el = this.textareaEl?.nativeElement;
    if (el) {
      el.style.height = 'auto';
      el.style.height = Math.min(el.scrollHeight, 128) + 'px';
    }
  }

  private resetTextareaHeight(): void {
    setTimeout(() => {
      const el = this.textareaEl?.nativeElement;
      if (el) el.style.height = 'auto';
    });
  }
}
