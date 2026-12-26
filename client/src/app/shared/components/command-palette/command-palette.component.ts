import { ChangeDetectionStrategy, Component, PLATFORM_ID, computed, inject, input } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { Router } from '@angular/router';
import {
  CommandGroup,
  FastCommandPaletteComponent,
  FastUiToastService,
} from '@primecoderin/fast-ui-angular';
import { injectHotkeys } from '@primecoderin/fast-ui-angular/signals';
import {
  Bookmark,
  Building2,
  CreditCard,
  FileText,
  Home,
  LogOut,
  MessageSquare,
  Moon,
  Palette,
  Plus,
  Shield,
  Sparkles,
  Sun,
  User,
  Users,
} from 'lucide';
import { CommandPaletteService } from '@core/services/command-palette.service';
import { UserService } from '@core/services/user.service';
import { ThemeService } from '@core/services/theme.service';
import { CopilotService } from '@core/services/copilot.service';
import { AuthService } from '@core/services/auth.service';
import { WorkspaceRouteService } from '@core/services/workspace-route.service';
import { ApiMessages } from '@core/constants/api-messages';
import { AppRoutes } from '@core/constants/app-routes';
import { isAdminRole } from '@core/utils/format.utils';

/**
 * Global keyboard-driven command palette (Ctrl/Cmd + K) providing instant route navigation,
 * workspace switching, Copilot launch, and theme toggling.
 */
@Component({
  selector: 'app-command-palette',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FastCommandPaletteComponent],
  template: `
    <fast-command-palette
      [open]="paletteService.isOpen()"
      (openChange)="paletteService.isOpen.set($event)"
      [groups]="groups()"
      [labels]="{
        title: 'Quick navigation & commands',
        placeholder: 'Jump to a page, switch workspace, or run a command...',
        noResults: 'No matching pages or actions'
      }"
    />
  `,
})
export class CommandPaletteComponent {
  protected readonly paletteService = inject(CommandPaletteService);
  private readonly userService = inject(UserService);
  private readonly themeService = inject(ThemeService);
  private readonly copilotService = inject(CopilotService);
  private readonly authService = inject(AuthService);
  private readonly workspaceRoute = inject(WorkspaceRouteService);
  private readonly toastService = inject(FastUiToastService);
  private readonly router = inject(Router);
  private readonly platformId = inject(PLATFORM_ID);

  role = input<'employer' | 'employee'>('employee');

  constructor() {
    injectHotkeys([
      [
        'mod+k',
        () => this.paletteService.toggle(),
        { enableOnEditable: true },
      ],
    ]);
  }

  readonly groups = computed<readonly CommandGroup[]>(() => {
    const active = this.userService.activeTenant();
    const isPersonal = active?.isPersonal ?? false;
    const isEmployer = this.role() === 'employer';
    const isDark = this.themeService.isDarkMode();
    const workspaces = this.userService.currentUser()?.memberships ?? [];

    const navItems = isEmployer
      ? [
          {
            id: 'nav-dashboard',
            label: 'Overview Dashboard',
            keywords: ['home', 'metrics', 'analytics', 'stats'],
            icon: Home,
            onSelect: () => this.workspaceRoute.resolveAndNavigate('/employer/dashboard'),
          },
          {
            id: 'nav-documents',
            label: 'Documents & Knowledge Base',
            keywords: ['files', 'pdf', 'upload', 'indexing'],
            icon: FileText,
            onSelect: () => this.workspaceRoute.resolveAndNavigate('/employer/documents'),
          },
          {
            id: 'nav-conversations',
            label: 'Conversations',
            keywords: ['chat', 'ask', 'ai'],
            icon: MessageSquare,
            onSelect: () => this.workspaceRoute.resolveAndNavigate('/employer/conversations'),
          },
          {
            id: 'nav-saved',
            label: 'Saved Answers',
            keywords: ['bookmarks', 'export', 'library'],
            icon: Bookmark,
            onSelect: () => this.workspaceRoute.resolveAndNavigate('/employer/saved-answers'),
          },
          ...(!isPersonal
            ? [
                {
                  id: 'nav-employees',
                  label: 'Employees & Invites',
                  keywords: ['team', 'members', 'users', 'invite'],
                  icon: Users,
                  onSelect: () => this.workspaceRoute.resolveAndNavigate('/employer/employees'),
                },
                {
                  id: 'nav-departments',
                  label: 'Departments',
                  keywords: ['org', 'teams', 'settings'],
                  icon: Building2,
                  onSelect: () => this.workspaceRoute.resolveAndNavigate('/employer/settings/departments'),
                },
                {
                  id: 'nav-user-groups',
                  label: 'User Groups & Permissions',
                  keywords: ['rbac', 'access', 'groups'],
                  icon: Shield,
                  onSelect: () => this.workspaceRoute.resolveAndNavigate('/employer/settings/user-groups'),
                },
                {
                  id: 'nav-branding',
                  label: 'White-Label Branding & Theme',
                  keywords: ['colors', 'logo', 'theme'],
                  icon: Palette,
                  onSelect: () => this.workspaceRoute.resolveAndNavigate('/employer/settings/branding'),
                },
                {
                  id: 'nav-audit-logs',
                  label: 'Audit Logs',
                  keywords: ['compliance', 'security', 'events'],
                  icon: FileText,
                  onSelect: () => this.workspaceRoute.resolveAndNavigate('/employer/settings/audit-logs'),
                },
                {
                  id: 'nav-subscription',
                  label: 'Subscription & Billing',
                  keywords: ['plan', 'invoices', 'upgrade', 'quota'],
                  icon: CreditCard,
                  onSelect: () => this.workspaceRoute.resolveAndNavigate('/employer/settings/subscription'),
                },
              ]
            : []),
          {
            id: 'nav-profile',
            label: 'My Profile',
            keywords: ['account', 'password', 'user'],
            icon: User,
            onSelect: () => this.workspaceRoute.resolveAndNavigate('/employer/profile'),
          },
        ]
      : [
          {
            id: 'nav-conversations',
            label: 'Conversations',
            keywords: ['ask', 'chat', 'ai'],
            icon: MessageSquare,
            onSelect: () => this.workspaceRoute.resolveAndNavigate('/employee/conversations'),
          },
          {
            id: 'nav-saved',
            label: 'Saved Answers',
            keywords: ['bookmarks', 'export', 'library'],
            icon: Bookmark,
            onSelect: () => this.workspaceRoute.resolveAndNavigate('/employee/saved-answers'),
          },
          {
            id: 'nav-profile',
            label: 'My Profile',
            keywords: ['account', 'workspaces'],
            icon: User,
            onSelect: () => this.workspaceRoute.resolveAndNavigate('/employee/profile'),
          },
        ];

    const actionItems = [
      {
        id: 'act-copilot',
        label: 'Open Normora Copilot',
        keywords: ['assistant', 'ai', 'help'],
        shortcut: 'Ctrl+J',
        icon: Sparkles,
        onSelect: () => this.copilotService.open(),
      },
      {
        id: 'act-theme',
        label: isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode',
        keywords: ['appearance', 'dark', 'light', 'theme'],
        icon: isDark ? Sun : Moon,
        onSelect: () => {
          this.themeService.toggleTheme();
          this.toastService.info(ApiMessages.ThemeSwitched(isDark ? 'Light' : 'Dark'));
        },
      },
      {
        id: 'act-new-workspace',
        label: 'Create Workspace',
        keywords: ['onboarding', 'organization', 'tenant'],
        icon: Plus,
        onSelect: () => void this.router.navigateByUrl(AppRoutes.Onboarding),
      },
      {
        id: 'act-logout',
        label: 'Sign Out',
        keywords: ['logout', 'exit'],
        icon: LogOut,
        onSelect: () => this.authService.logout(),
      },
    ];

    const workspaceItems = workspaces
      .filter(ws => ws.tenantId !== active?.tenantId)
      .map(ws => ({
        id: `ws-${ws.tenantId}`,
        label: `Switch to ${ws.tenantName}`,
        keywords: [ws.tenantSlug, ws.role || 'member'],
        shortcut: ws.role || 'Member',
        icon: ws.isPersonal ? User : Building2,
        onSelect: () => {
          this.userService.setActiveTenant(ws.tenantId);
          const target = isAdminRole(ws.role)
            ? AppRoutes.WorkspaceEmployerDashboard(ws.tenantSlug)
            : AppRoutes.WorkspaceEmployeeConversations(ws.tenantSlug);
          if (isPlatformBrowser(this.platformId)) {
            window.location.href = target;
          } else {
            void this.router.navigateByUrl(target);
          }
        },
      }));

    const result: CommandGroup[] = [
      { id: 'navigation', label: 'Navigation', items: navItems },
      { id: 'actions', label: 'Quick Actions', items: actionItems },
    ];

    if (workspaceItems.length > 0) {
      result.push({ id: 'workspaces', label: 'Workspaces', items: workspaceItems });
    }

    return result;
  });
}
