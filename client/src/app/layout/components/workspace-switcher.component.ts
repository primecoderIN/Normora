import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import {
  FastIconComponent,
  FastMenuComponent,
  FastMenuItemComponent,
  FastMenuSeparatorComponent,
  FastTooltipComponent,
} from '@primecoderin/fast-ui-angular';
import { Building2, ChevronDown, Plus, User } from 'lucide';
import { AppRoutes } from '@core/constants/app-routes';
import { UserService } from '@core/services/user.service';
import { isAdminRole } from '@core/utils/format.utils';

/**
 * Shared workspace switcher menu supporting expanded desktop sidebar,
 * collapsed desktop icon rail, and mobile drawer contexts.
 */
@Component({
  selector: 'app-workspace-switcher',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    FastIconComponent,
    FastMenuComponent,
    FastMenuItemComponent,
    FastMenuSeparatorComponent,
    FastTooltipComponent,
  ],
  template: `
    @if (activeWorkspace(); as active) {
      <div
        class="flex items-center gap-2 p-2 my-4 bg-white/5 hover:bg-white/8 border border-white/10 rounded-xl transition-colors w-full"
        [class.justify-center]="collapsed()"
        [class.p-1.5]="collapsed()"
      >
        <fast-menu
          placement="bottom-start"
          aria-label="Switch workspace"
          [className]="collapsed() ? 'inline-flex' : 'w-full min-w-0 flex-1 block'"
        >
          @if (collapsed()) {
            <fast-tooltip slot="trigger" [content]="'Switch workspace (' + active.tenantName + ')'" placement="end">
              <button
                type="button"
                class="flex items-center justify-center w-7 h-7 rounded-lg bg-primary-500/20 text-primary-400 hover:bg-primary-500/30 border border-primary-500/30 cursor-pointer transition-colors"
                aria-label="Switch workspace"
              >
                <fast-icon [icon]="active.isPersonal ? userIcon : buildingIcon" className="w-3.5 h-3.5" />
              </button>
            </fast-tooltip>
          } @else {
            <button
              slot="trigger"
              type="button"
              class="flex items-center gap-2 w-full text-left cursor-pointer text-white hover:text-primary-200 transition-colors min-w-0"
              aria-label="Switch workspace"
            >
              <span class="flex items-center justify-center w-7 h-7 rounded-lg bg-primary-500/20 text-primary-400 shrink-0 border border-primary-500/30">
                <fast-icon [icon]="active.isPersonal ? userIcon : buildingIcon" className="w-3.5 h-3.5" />
              </span>
              <span class="min-w-0 flex-1 block">
                <span class="block text-xs font-semibold text-white truncate">{{ active.tenantName }}</span>
                <span class="block text-[10px] text-slate-400 truncate capitalize">{{ active.role || defaultRoleLabel() }}</span>
              </span>
              <fast-icon [icon]="chevronDownIcon" className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            </button>
          }

          @for (ws of allWorkspaces(); track ws.tenantId) {
            <fast-menu-item
              [icon]="ws.isPersonal ? userIcon : buildingIcon"
              [shortcut]="ws.tenantId === active.tenantId ? 'Active' : undefined"
              (selected)="changeWorkspace(ws.tenantId)"
            >
              {{ ws.tenantName }}
            </fast-menu-item>
          }
          <fast-menu-separator />
          <fast-menu-item [icon]="plusIcon" (selected)="goToOnboarding()">
            Create workspace
          </fast-menu-item>
        </fast-menu>

        @if (!collapsed()) {
          <fast-tooltip content="Create workspace" placement="bottom">
            <a
              routerLink="/onboarding"
              (click)="navigated.emit()"
              class="flex items-center justify-center flex-none w-7 h-7 bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white rounded-lg transition-colors cursor-pointer"
              aria-label="Create workspace"
            >
              <fast-icon [icon]="plusIcon" className="w-3.5 h-3.5" />
            </a>
          </fast-tooltip>
        }
      </div>
    }
  `,
})
export class WorkspaceSwitcherComponent {
  private readonly userService = inject(UserService);
  private readonly router = inject(Router);

  readonly collapsed = input<boolean>(false);
  readonly defaultRoleLabel = input<string>('Member');
  readonly navigated = output<void>();

  protected readonly buildingIcon = Building2;
  protected readonly userIcon = User;
  protected readonly plusIcon = Plus;
  protected readonly chevronDownIcon = ChevronDown;

  protected readonly activeWorkspace = computed(() => this.userService.activeTenant());
  protected readonly allWorkspaces = computed(() => this.userService.currentUser()?.memberships ?? []);

  changeWorkspace(tenantId: string): void {
    const target = this.allWorkspaces().find(m => m.tenantId === tenantId);
    if (!target) return;

    this.userService.setActiveTenant(tenantId);
    this.navigated.emit();

    const url = isAdminRole(target.role)
      ? AppRoutes.WorkspaceEmployerDashboard(target.tenantSlug)
      : AppRoutes.WorkspaceEmployeeConversations(target.tenantSlug);
    void this.router.navigateByUrl(url);
  }

  goToOnboarding(): void {
    this.navigated.emit();
    void this.router.navigateByUrl(AppRoutes.Onboarding);
  }
}
