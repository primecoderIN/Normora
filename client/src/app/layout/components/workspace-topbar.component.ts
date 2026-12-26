import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { FastIconComponent, FastKbdComponent, FastStatusBadgeComponent } from '@primecoderin/fast-ui-angular';
import { Building2, Search, Sparkles } from 'lucide';
import { CommandPaletteService } from '@core/services/command-palette.service';
import { CopilotService } from '@core/services/copilot.service';
import { UserService } from '@core/services/user.service';

/**
 * Shared desktop top bar for Employer and Employee workspace layouts.
 */
@Component({
  selector: 'app-workspace-topbar',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FastIconComponent, FastKbdComponent, FastStatusBadgeComponent],
  template: `
    <header class="hidden md:flex items-center justify-between px-5 py-2.5 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex-none z-10 gap-3">
      <div class="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 min-w-0">
        <fast-icon [icon]="buildingIcon" className="w-3.5 h-3.5 text-slate-400 shrink-0" />
        <span class="font-bold text-slate-800 dark:text-slate-200 truncate">
          {{ userService.activeTenant()?.tenantName }}
        </span>
        <span>/</span>
        <span class="text-primary-600 dark:text-primary-400 font-semibold shrink-0">{{ portalLabel() }}</span>
      </div>

      <div class="flex items-center gap-2.5 shrink-0">
        <button
          type="button"
          (click)="commandPalette.open()"
          class="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-slate-100/80 dark:bg-slate-800 hover:bg-slate-200/70 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-xs text-slate-500 dark:text-slate-300 cursor-pointer transition-colors"
          aria-label="Open command palette"
        >
          <fast-icon [icon]="searchIcon" className="w-3.5 h-3.5" />
          <span class="hidden lg:inline">Quick jump...</span>
          <fast-kbd [keys]="['Ctrl', 'K']" />
        </button>

        <fast-status-badge
          size="small"
          tone="success"
          [label]="statusLabel()"
          [dot]="true"
          className="hidden lg:inline-flex"
        />

        @if (!copilotService.isFullPageConversation()) {
          <button
            type="button"
            (click)="copilotService.open()"
            class="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-linear-to-r from-primary-600 via-indigo-600 to-purple-600 hover:from-primary-500 hover:to-indigo-500 text-white text-xs font-semibold shadow-xs cursor-pointer transition-colors duration-200 border border-white/10"
          >
            <fast-icon [icon]="sparklesIcon" className="w-3.5 h-3.5" />
            <span>Ask Copilot</span>
            <fast-kbd [keys]="['Ctrl', 'J']" className="hidden lg:inline-flex bg-white/20! text-white! border-white/25!" />
          </button>
        }
      </div>
    </header>
  `,
})
export class WorkspaceTopbarComponent {
  protected readonly userService = inject(UserService);
  protected readonly commandPalette = inject(CommandPaletteService);
  protected readonly copilotService = inject(CopilotService);

  readonly portalLabel = input.required<string>();
  readonly statusLabel = input<string>('Knowledge Engine Online');

  protected readonly buildingIcon = Building2;
  protected readonly searchIcon = Search;
  protected readonly sparklesIcon = Sparkles;
}
