import { Component, computed, inject } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import {
  DescriptionListItem,
  FastAvatarComponent,
  FastButtonComponent,
  FastCardComponent,
  FastDescriptionListComponent,
  FastIconComponent,
  FastSkeletonCardComponent,
  FastStatusBadgeComponent,
} from '@primecoderin/fast-ui-angular';
import { Building2, ExternalLink, User } from 'lucide';
import { UserService } from '@core/services/user.service';
import { AuthService } from '@core/services/auth.service';

@Component({
  selector: 'app-employee-profile',
  standalone: true,
  imports: [
    CommonModule,
    FastAvatarComponent,
    FastButtonComponent,
    FastCardComponent,
    FastDescriptionListComponent,
    FastIconComponent,
    FastSkeletonCardComponent,
    FastStatusBadgeComponent,
  ],
  providers: [DatePipe],
  template: `
    <div class="flex flex-col gap-5 max-w-3xl page-enter">
      <!-- Header -->
      <header class="flex flex-col gap-0.5">
        <p class="text-[0.6875rem] font-extrabold uppercase tracking-wider text-primary-600 dark:text-primary-400 m-0">Account</p>
        <h1 class="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white leading-tight m-0">My Profile</h1>
        <p class="text-xs sm:text-sm text-slate-500 dark:text-slate-400 m-0 mt-0.5">
          View your personal details and workspace memberships.
        </p>
      </header>

      @if (userService.currentUser(); as currentUser) {
        <div class="flex flex-col gap-4">

          <!-- Profile Card -->
          <fast-card variant="outlined" padding="none" className="bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 overflow-hidden shadow-xs">
            <div class="px-5 py-3 border-b border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/40">
              <h2 class="text-sm font-semibold text-slate-800 dark:text-slate-100 m-0">Personal Details</h2>
            </div>
            <div class="p-5 flex flex-col gap-5">
              <div class="flex items-center gap-4">
                <fast-avatar
                  [name]="currentUser.displayName || currentUser.email || 'User'"
                  size="large"
                  tone="solid"
                  shape="circle"
                  className="shrink-0"
                />
                <div class="flex flex-col gap-0.5 min-w-0">
                  <h3 class="text-base font-bold text-slate-900 dark:text-white m-0 truncate">
                    {{ currentUser.displayName || 'User' }}
                  </h3>
                  <span class="text-xs text-slate-500 dark:text-slate-400 truncate">{{ currentUser.email }}</span>
                </div>
              </div>

              <fast-description-list
                [items]="personalDetailsItems()"
                [columns]="3"
                orientation="stacked"
                [divided]="false"
              />
            </div>
          </fast-card>

          <!-- Workspaces Card -->
          <fast-card variant="outlined" padding="none" className="bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 overflow-hidden shadow-xs">
            <div class="px-5 py-3 border-b border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/40">
              <h2 class="text-sm font-semibold text-slate-800 dark:text-slate-100 m-0">My Workspaces</h2>
            </div>
            <div class="flex flex-col">
              @for (workspace of currentUser.memberships; track workspace.tenantId) {
                <div class="flex items-center justify-between px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 last:border-b-0 hover:bg-slate-50 dark:hover:bg-slate-950/50 transition-colors">
                  <div class="flex items-center gap-3 min-w-0">
                    <div class="flex items-center justify-center w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 shrink-0">
                      <fast-icon [icon]="workspace.isPersonal ? userIcon : buildingIcon" className="w-4 h-4" />
                    </div>
                    <div class="flex flex-col min-w-0">
                      <span class="text-sm font-semibold text-slate-900 dark:text-white truncate">{{ workspace.tenantName }}</span>
                      <span class="text-xs text-slate-500 dark:text-slate-400 capitalize">{{ workspace.role }}</span>
                    </div>
                  </div>
                  @if (workspace.tenantId === userService.activeTenant()?.tenantId) {
                    <fast-status-badge size="small" tone="success" label="Active" [dot]="true" />
                  }
                </div>
              }
            </div>
          </fast-card>

          <!-- Actions -->
          <section class="flex flex-col gap-1.5 pt-1">
            <div class="self-start">
              <fast-button
                variant="outline"
                size="small"
                [icon]="externalLinkIcon"
                (clicked)="manageAccount()"
              >
                Manage account settings
              </fast-button>
            </div>
            <p class="text-xs text-slate-500 dark:text-slate-400 m-0 max-w-lg">
              Update your password or configure multi-factor authentication securely through the identity provider.
            </p>
          </section>

        </div>
      } @else {
        <!-- Loading -->
        <div class="flex flex-col gap-4">
          <fast-skeleton-card [hasMedia]="true" [lines]="2" label="Loading personal details" />
          <fast-skeleton-card [hasMedia]="false" [lines]="3" label="Loading workspace memberships" />
        </div>
      }
    </div>
  `
})
export class ProfileComponent {
  userService = inject(UserService);
  authService = inject(AuthService);
  private datePipe = inject(DatePipe);

  protected readonly buildingIcon = Building2;
  protected readonly userIcon = User;
  protected readonly externalLinkIcon = ExternalLink;

  personalDetailsItems = computed<DescriptionListItem[]>(() => {
    const user = this.userService.currentUser();
    if (!user) return [];
    const createdAt = user.createdAt ? (this.datePipe.transform(user.createdAt, 'mediumDate') ?? '—') : '—';
    return [
      { term: 'Email address', description: user.email || '—' },
      { term: 'Member since', description: createdAt },
      { term: 'Workspaces', description: String(user.memberships?.length ?? 0) },
    ];
  });

  manageAccount() {
    // Open the Keycloak account management page
    this.authService.manageAccount();
  }
}
