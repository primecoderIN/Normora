import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import {
  FastAvatarComponent,
  FastIconComponent,
  FastTooltipComponent,
} from '@primecoderin/fast-ui-angular';
import {
  Bookmark,
  Building2,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  FileCheck,
  FileText,
  Home,
  LogOut,
  Menu,
  MessageSquare,
  Moon,
  Palette,
  Search,
  Shield,
  Sun,
  User,
  Users,
  X,
} from 'lucide';
import { AuthService } from '@core/services/auth.service';
import { UserService } from '@core/services/user.service';
import { ThemeService } from '@core/services/theme.service';
import { TenantBrandingService } from '@core/services/tenant-branding.service';
import { CommandPaletteService } from '@core/services/command-palette.service';
import { CopilotSidebarComponent } from '@shared/components/copilot-sidebar/copilot-sidebar.component';
import { CommandPaletteComponent } from '@shared/components/command-palette/command-palette.component';
import { BrandMarkComponent } from '@shared/components/brand-mark/brand-mark.component';
import { WorkspaceSwitcherComponent } from '../components/workspace-switcher.component';
import { WorkspaceTopbarComponent } from '../components/workspace-topbar.component';
import { PendingInvitationsBannerComponent } from '../components/pending-invitations-banner.component';

@Component({
  selector: 'app-employer-layout',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:keydown.escape)': 'closeMobileDrawer()',
  },
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    FastAvatarComponent,
    FastIconComponent,
    FastTooltipComponent,
    CopilotSidebarComponent,
    CommandPaletteComponent,
    BrandMarkComponent,
    WorkspaceSwitcherComponent,
    WorkspaceTopbarComponent,
    PendingInvitationsBannerComponent,
  ],
  templateUrl: './employer-layout.html',
})
export class EmployerLayout {
  private readonly authService = inject(AuthService);
  protected readonly userService = inject(UserService);
  protected readonly themeService = inject(ThemeService);
  protected readonly brandingService = inject(TenantBrandingService);
  protected readonly commandPalette = inject(CommandPaletteService);

  protected readonly bookmarkIcon = Bookmark;
  protected readonly buildingIcon = Building2;
  protected readonly userIcon = User;
  protected readonly chevronLeftIcon = ChevronLeft;
  protected readonly chevronRightIcon = ChevronRight;
  protected readonly homeIcon = Home;
  protected readonly fileTextIcon = FileText;
  protected readonly messageIcon = MessageSquare;
  protected readonly usersIcon = Users;
  protected readonly shieldIcon = Shield;
  protected readonly paletteIcon = Palette;
  protected readonly auditIcon = FileCheck;
  protected readonly billingIcon = CreditCard;
  protected readonly sunIcon = Sun;
  protected readonly moonIcon = Moon;
  protected readonly logoutIcon = LogOut;
  protected readonly menuIcon = Menu;
  protected readonly closeIcon = X;
  protected readonly searchIcon = Search;

  readonly isSidebarExpanded = signal(true);
  readonly isMobileDrawerOpen = signal(false);

  readonly activeWorkspace = computed(() => this.userService.activeTenant());
  readonly workspaceSlug = computed(() => this.activeWorkspace()?.tenantSlug ?? '');

  toggleMobileDrawer(): void {
    this.isMobileDrawerOpen.update(v => !v);
  }

  closeMobileDrawer(): void {
    if (this.isMobileDrawerOpen()) {
      this.isMobileDrawerOpen.set(false);
    }
  }

  logout(): void {
    this.authService.logout();
  }
}
