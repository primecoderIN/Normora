import { Component, inject, signal, computed } from '@angular/core';
import { RouterOutlet, RouterLink, RouterLinkActive, Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import {
  FastAvatarComponent,
  FastButtonComponent,
  FastIconComponent,
  FastKbdComponent,
  FastMenuComponent,
  FastMenuItemComponent,
  FastMenuSeparatorComponent,
  FastStatusBadgeComponent,
  FastTooltipComponent,
  FastUiToastService,
} from '@primecoderin/fast-ui-angular';
import {
  Building2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  FileCheck,
  FileText,
  Home,
  LogOut,
  Mail,
  Menu,
  MessageSquare,
  Moon,
  Palette,
  Plus,
  Search,
  Shield,
  Sparkles,
  Sun,
  User,
  Users,
  X,
} from 'lucide';
import { AuthService } from '../../core/services/auth.service';
import { UserService } from '../../core/services/user.service';
import { TenantService } from '../../core/services/tenant.service';
import { InvitationService } from '@core/services/invitation.service';
import { ThemeService } from '@core/services/theme.service';
import { TenantBrandingService } from '@core/services/tenant-branding.service';
import { CopilotService } from '@core/services/copilot.service';
import { CommandPaletteService } from '@core/services/command-palette.service';
import { CopilotSidebarComponent } from '@shared/components/copilot-sidebar/copilot-sidebar.component';
import { CommandPaletteComponent } from '@shared/components/command-palette/command-palette.component';
import { BrandMarkComponent } from '@shared/components/brand-mark/brand-mark.component';
import { ApiMessages } from '@core/constants/api-messages';

@Component({
  selector: 'app-employer-layout',
  standalone: true,
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    CommonModule,
    FastAvatarComponent,
    FastButtonComponent,
    FastKbdComponent,
    FastMenuComponent,
    FastMenuItemComponent,
    FastMenuSeparatorComponent,
    FastIconComponent,
    FastStatusBadgeComponent,
    FastTooltipComponent,
    CopilotSidebarComponent,
    CommandPaletteComponent,
    BrandMarkComponent,
  ],
  templateUrl: './employer-layout.html',
})
export class EmployerLayout {
  private authService = inject(AuthService);
  private router = inject(Router);
  public userService = inject(UserService);
  public tenantService = inject(TenantService);
  private invitationService = inject(InvitationService);
  public themeService = inject(ThemeService);
  public brandingService = inject(TenantBrandingService);
  public copilotService = inject(CopilotService);
  public commandPalette = inject(CommandPaletteService);
  private toastService = inject(FastUiToastService);
  protected readonly buildingIcon = Building2;
  protected readonly userIcon = User;
  protected readonly plusIcon = Plus;
  protected readonly chevronDownIcon = ChevronDown;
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
  protected readonly sparklesIcon = Sparkles;
  protected readonly sunIcon = Sun;
  protected readonly moonIcon = Moon;
  protected readonly logoutIcon = LogOut;
  protected readonly menuIcon = Menu;
  protected readonly closeIcon = X;
  protected readonly searchIcon = Search;
  protected readonly mailIcon = Mail;
  isAccepting = signal(false);
  isSidebarExpanded = signal(true);
  isMobileDrawerOpen = signal(false);

  toggleMobileDrawer() {
    this.isMobileDrawerOpen.update(v => !v);
  }

  closeMobileDrawer() {
    this.isMobileDrawerOpen.set(false);
  }

  goToOnboarding() {
    this.closeMobileDrawer();
    void this.router.navigateByUrl('/onboarding');
  }

  logout() {
    this.authService.logout();
  }

  // Retrieve the currently active workspace, falling back to their first available workspace if none is explicitly selected
  activeWorkspace = computed(() => {
    const user = this.userService.currentUser();
    if (!user) return null;
    const activeId = this.userService.activeTenantId();
    return user.memberships.find(m => m.tenantId === activeId) || user.memberships[0];
  });

  otherWorkspaces = computed(() => {
    const user = this.userService.currentUser();
    if (!user) return [];
    const activeId = this.activeWorkspace()?.tenantId;
    return user.memberships.filter(m => m.tenantId !== activeId);
  });

  allWorkspaces = computed(() => {
    return this.userService.currentUser()?.memberships || [];
  });


  // Switch the user's active workspace and enforce role-based redirection based on their access level in the new workspace
  changeWorkspace(tenantId: string) {
    this.userService.activeTenantId.set(tenantId);
    
    // Check if the new workspace is employee only so we can redirect them appropriately
    const newWorkspace = this.userService.currentUser()?.memberships.find(m => m.tenantId === tenantId);
    if (newWorkspace) {
      if (newWorkspace.role?.toLowerCase() !== 'admin') {
        window.location.href = `/app/workspaces/${newWorkspace.tenantSlug}/employee/conversations`;
      } else {
        window.location.href = `/app/workspaces/${newWorkspace.tenantSlug}/employer/dashboard`;
      }
    } else {
      window.location.reload();
    }
  }

  acceptInvite(token: string) {
    if (this.isAccepting()) return;
    this.isAccepting.set(true);
    this.invitationService.acceptInvitation(token).subscribe({
      next: () => window.location.reload(),
      error: (err: { error?: { message?: string } }) => {
        this.toastService.error(`${ApiMessages.InvitationAcceptFailed.summary}: ${err.error?.message || ApiMessages.InvitationAcceptFailed.detail}`);
        this.isAccepting.set(false);
      }
    });
  }

  rejectInvite(token: string) {
    if (this.isAccepting()) return;
    this.isAccepting.set(true);
    this.invitationService.rejectInvitation(token).subscribe({
      next: () => window.location.reload(),
      error: (err: { error?: { message?: string } }) => {
        this.toastService.error(`${ApiMessages.InvitationRejectFailed.summary}: ${err.error?.message || ApiMessages.InvitationRejectFailed.detail}`);
        this.isAccepting.set(false);
      }
    });
  }
}
