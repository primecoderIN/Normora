import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, PLATFORM_ID, computed, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import {
  FastAlertComponent,
  FastButtonComponent,
  FastCardComponent,
  FastIconTileComponent,
  FastResultComponent,
  FastSpinnerComponent,
} from '@primecoderin/fast-ui-angular';
import { ArrowRight, Check, KeyRound, Mail, X } from 'lucide';
import { ApiMessages } from '@core/constants/api-messages';
import { AppRoutes } from '@core/constants/app-routes';
import { StorageKeys } from '@core/constants/storage-keys';
import { AuthService } from '@core/services/auth.service';
import { UserService } from '@core/services/user.service';
import { InvitationService, InvitationDto } from '@core/services/invitation.service';
import { resolveDefaultWorkspaceRoute } from '@core/utils/workspace-navigation.utils';
import { BrandMarkComponent } from '@shared/components/brand-mark/brand-mark.component';

@Component({
  selector: 'app-accept-invite',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    BrandMarkComponent,
    FastAlertComponent,
    FastButtonComponent,
    FastCardComponent,
    FastIconTileComponent,
    FastResultComponent,
    FastSpinnerComponent,
  ],
  template: `
    <main class="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col justify-center py-10 px-4 sm:px-6 lg:px-8">
      <div class="sm:mx-auto sm:w-full sm:max-w-md text-center mb-5 page-enter">
        <div class="flex justify-center mb-3">
          <app-brand-mark sizeClass="size-10" [decorative]="false" />
        </div>
        <h1 class="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight m-0">
          Workspace Invitation
        </h1>
      </div>

      <div class="sm:mx-auto sm:w-full sm:max-w-md page-enter">
        <fast-card
          variant="elevated"
          padding="large"
          className="bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 shadow-lg"
        >
          @if (isLoading()) {
            <div class="flex flex-col items-center justify-center py-6 gap-3">
              <fast-spinner size="medium" label="Verifying invitation" />
              <p class="text-sm text-slate-500 dark:text-slate-400 m-0">Checking invitation details…</p>
            </div>
          }

          @if (!isLoading() && error()) {
            <div class="space-y-4">
              <fast-alert
                tone="error"
                title="Unable to use invitation"
                [description]="error()"
              />
              <fast-button variant="outline" size="small" [fullWidth]="true" (clicked)="goToApp()">
                Return to Normora
              </fast-button>
            </div>
          }

          @if (!isLoading() && invitation()) {
            <div class="flex flex-col items-center text-center gap-4">
              <fast-icon-tile [icon]="mailIcon" tone="brand" size="large" />
              <div>
                <h2 class="text-base font-bold text-slate-900 dark:text-white m-0">
                  Join {{ invitation()?.tenantName }}
                </h2>
                <p class="text-sm text-slate-500 dark:text-slate-400 mt-1 mb-0">
                  You have been invited to collaborate in
                  <strong class="text-slate-800 dark:text-slate-200">{{ invitation()?.tenantName }}</strong>.
                </p>
              </div>

              @if (isAuthenticated()) {
                <div class="w-full space-y-2.5 pt-1">
                  <fast-button
                    variant="primary"
                    size="medium"
                    [fullWidth]="true"
                    [icon]="checkIcon"
                    [isLoading]="isAccepting()"
                    [disabled]="isAccepting()"
                    (clicked)="acceptInvite()"
                  >
                    Accept Invitation
                  </fast-button>
                  <fast-button
                    variant="outline"
                    size="medium"
                    [fullWidth]="true"
                    [icon]="xIcon"
                    [disabled]="isAccepting()"
                    (clicked)="rejectInvite()"
                  >
                    Decline Invitation
                  </fast-button>
                </div>
              } @else {
                <div class="w-full pt-1">
                  <fast-button
                    variant="primary"
                    size="medium"
                    [fullWidth]="true"
                    [icon]="keyIcon"
                    (clicked)="loginAndAccept()"
                  >
                    Log In to Accept
                  </fast-button>
                </div>
              }
            </div>
          }

          @if (!isLoading() && success()) {
            <fast-result
              status="success"
              headingLevel="h2"
              announce="polite"
              title="You're in!"
              [description]="acceptSuccessMessage"
              className="border-0! bg-transparent! p-0!"
            >
              <fast-button
                variant="primary"
                size="small"
                [trailingIcon]="arrowRightIcon"
                (clicked)="goToApp()"
              >
                Continue to Workspace
              </fast-button>
            </fast-result>
          }
        </fast-card>
      </div>
    </main>
  `,
})
export class AcceptInviteComponent implements OnInit {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly destroyRef = inject(DestroyRef);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly authService = inject(AuthService);
  private readonly userService = inject(UserService);
  private readonly invitationService = inject(InvitationService);

  protected readonly mailIcon = Mail;
  protected readonly checkIcon = Check;
  protected readonly xIcon = X;
  protected readonly keyIcon = KeyRound;
  protected readonly arrowRightIcon = ArrowRight;

  private token: string | null = null;
  readonly acceptSuccessMessage = ApiMessages.InvitationAccepted.detail;

  readonly invitation = signal<InvitationDto | null>(null);
  readonly isLoading = signal(true);
  readonly isAccepting = signal(false);
  readonly error = signal('');
  readonly success = signal(false);
  readonly isAuthenticated = computed(
    () => this.authService.isAuthenticatedSignal() || Boolean(this.userService.currentUser())
  );

  ngOnInit(): void {
    this.token = this.route.snapshot.queryParamMap.get('token');

    if (!this.token) {
      this.clearPendingToken();
      this.error.set(ApiMessages.InvalidInvitation);
      this.isLoading.set(false);
      return;
    }

    this.loadInvitation();
  }

  private clearPendingToken(): void {
    if (isPlatformBrowser(this.platformId)) {
      localStorage.removeItem(StorageKeys.PendingInvitation);
    }
  }

  private loadInvitation(): void {
    this.invitationService
      .getInvitation(this.token!)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res: { success?: boolean; data?: InvitationDto; message?: string }) => {
          this.isLoading.set(false);
          if (res.success && res.data) {
            if (res.data.status !== 'Pending') {
              this.clearPendingToken();
              this.error.set(ApiMessages.InvitationAlreadyAccepted);
            } else if (new Date(res.data.expiresAt) < new Date()) {
              this.clearPendingToken();
              this.error.set(ApiMessages.InvitationExpired);
            } else {
              this.invitation.set(res.data);
            }
          } else {
            this.clearPendingToken();
            this.error.set(res.message || ApiMessages.InvitationInvalidOrMissing);
          }
        },
        error: (err: { error?: { message?: string } }) => {
          this.isLoading.set(false);
          this.clearPendingToken();
          this.error.set(err.error?.message || ApiMessages.InvitationInvalidOrMissing);
        },
      });
  }

  loginAndAccept(): void {
    if (isPlatformBrowser(this.platformId) && this.token) {
      localStorage.setItem(StorageKeys.PendingInvitation, this.token);
    }
    this.authService.login();
  }

  acceptInvite(): void {
    if (!this.token) return;

    this.isAccepting.set(true);
    this.error.set('');

    this.invitationService
      .acceptInvitation(this.token)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res: { success?: boolean; message?: string }) => {
          if (res.success) {
            this.clearPendingToken();
            this.userService
              .refreshMe()
              .pipe(takeUntilDestroyed(this.destroyRef))
              .subscribe(() => {
                this.isAccepting.set(false);
                this.success.set(true);
                this.invitation.set(null);
              });
          } else {
            this.isAccepting.set(false);
            this.error.set(res.message || ApiMessages.InvitationAcceptFailed.detail);
          }
        },
        error: (err: { error?: { message?: string } }) => {
          this.isAccepting.set(false);
          this.error.set(err.error?.message || ApiMessages.InvitationAcceptFailed.detail);
        },
      });
  }

  rejectInvite(): void {
    if (!this.token) return;

    this.isAccepting.set(true);
    this.error.set('');

    this.invitationService
      .rejectInvitation(this.token)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res: { success?: boolean; message?: string }) => {
          this.isAccepting.set(false);
          if (res.success) {
            this.clearPendingToken();
            this.goToApp();
          } else {
            this.error.set(res.message || ApiMessages.InvitationRejectFailed.detail);
          }
        },
        error: (err: { error?: { message?: string } }) => {
          this.isAccepting.set(false);
          this.error.set(err.error?.message || ApiMessages.InvitationRejectFailed.detail);
        },
      });
  }

  goToApp(): void {
    const user = this.userService.currentUser();
    if (this.isAuthenticated() && user) {
      const target = resolveDefaultWorkspaceRoute(user, this.userService.activeTenant());
      void this.router.navigateByUrl(target);
      return;
    }
    void this.router.navigate([AppRoutes.Login]);
  }
}
