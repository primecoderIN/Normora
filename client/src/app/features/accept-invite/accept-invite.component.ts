import { Component, inject, OnInit, signal } from '@angular/core';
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
import { AuthService } from '@core/services/auth.service';
import { InvitationService, InvitationDto } from '@core/services/invitation.service';
import { take } from 'rxjs';

@Component({
  selector: 'app-accept-invite',
  standalone: true,
  imports: [
    FastAlertComponent,
    FastButtonComponent,
    FastCardComponent,
    FastIconTileComponent,
    FastResultComponent,
    FastSpinnerComponent,
  ],
  template: `
    <div class="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col justify-center py-10 px-4 sm:px-6 lg:px-8">
      <div class="sm:mx-auto sm:w-full sm:max-w-md text-center mb-5 page-enter">
        <div class="inline-flex items-center justify-center w-9 h-9 bg-linear-to-br from-primary-600 to-indigo-600 rounded-xl font-extrabold text-white text-sm shadow-sm mb-3">
          N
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
                  You have been invited to collaborate in <strong class="text-slate-800 dark:text-slate-200">{{ invitation()?.tenantName }}</strong>.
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
                Continue to App
              </fast-button>
            </fast-result>
          }
        </fast-card>
      </div>
    </div>
  `,
})
export class AcceptInviteComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private authService = inject(AuthService);
  private invitationService = inject(InvitationService);

  protected readonly mailIcon = Mail;
  protected readonly checkIcon = Check;
  protected readonly xIcon = X;
  protected readonly keyIcon = KeyRound;
  protected readonly arrowRightIcon = ArrowRight;

  token: string | null = null;
  readonly acceptSuccessMessage = ApiMessages.InvitationAccepted.detail;

  // State Signals
  invitation = signal<InvitationDto | null>(null);
  isLoading = signal(true);
  isAccepting = signal(false);
  error = signal('');
  success = signal(false);
  isAuthenticated = signal(false);

  ngOnInit() {
    this.token = this.route.snapshot.queryParamMap.get('token');

    if (!this.token) {
      this.error.set(ApiMessages.InvalidInvitation);
      this.isLoading.set(false);
      return;
    }

    // Check if user is logged in via BFF
    this.authService.checkAuth().pipe(take(1)).subscribe((isAuthenticated) => {
      this.isAuthenticated.set(isAuthenticated);
      this.loadInvitation();
    });
  }

  loadInvitation() {
    // Invitation details are safe to inspect anonymously; the API remains authoritative
    // when accepting and requires the authenticated email to match the recipient.
    this.invitationService.getInvitation(this.token!).subscribe({
      next: (res: { success?: boolean; data?: InvitationDto; message?: string }) => {
        this.isLoading.set(false);
        if (res.success && res.data) {
          this.invitation.set(res.data);
          if (this.invitation()!.status !== 'Pending') {
            this.error.set(ApiMessages.InvitationAlreadyAccepted);
            this.invitation.set(null);
          } else if (new Date(this.invitation()!.expiresAt) < new Date()) {
            this.error.set(ApiMessages.InvitationExpired);
            this.invitation.set(null);
          }
        } else {
          this.error.set(res.message || ApiMessages.InvitationInvalidOrMissing);
        }
      },
      error: (err: { error?: { message?: string } }) => {
        this.isLoading.set(false);
        this.error.set(err.error?.message || ApiMessages.InvitationInvalidOrMissing);
      },
    });
  }

  loginAndAccept() {
    // Cross-Redirect State Preservation:
    // When an unauthenticated user arrives via an email invitation link, we save the invitation
    // token to localStorage ('pending_invitation') before initiating the OIDC full-page redirect to Keycloak.
    // Upon successful authentication, the BFF callback handler reads this key and redirects back
    // to this page to complete the acceptance workflow without losing context.
    localStorage.setItem('pending_invitation', this.token!);
    this.authService.login();
  }

  acceptInvite() {
    // Authoritative Invitation Acceptance:
    // Dispatches POST /api/invitations/accept with the invitation token.
    // Backend security invariants enforced:
    // 1. Authenticated email must match invitation email exactly (anti-account-hijacking defense).
    // 2. Token must not be expired or previously processed.
    // 3. Quota check: Tenant must have available employee seats under active TenantPlan.
    // 4. JIT provisioning: Adds user to TenantMembership with TenantRole.Employee.
    if (!this.token) return;

    this.isAccepting.set(true);
    this.error.set('');

    this.invitationService.acceptInvitation(this.token).subscribe({
      next: (res: { success?: boolean; message?: string }) => {
        this.isAccepting.set(false);
        if (res.success) {
          this.success.set(true);
          this.invitation.set(null);
          localStorage.removeItem('pending_invitation');
        } else {
          this.error.set(res.message || ApiMessages.InvitationAcceptFailed.detail);
        }
      },
      error: (err: { error?: { message?: string } }) => {
        this.isAccepting.set(false);
        this.error.set(err.error?.message || ApiMessages.InvitationAcceptFailed.detail);
      },
    });
  }

  rejectInvite() {
    if (!this.token) return;

    this.isAccepting.set(true);
    this.error.set('');

    this.invitationService.rejectInvitation(this.token).subscribe({
      next: (res: { success?: boolean; message?: string }) => {
        this.isAccepting.set(false);
        if (res.success) {
          this.router.navigate(['/']);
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

  goToApp() {
    this.router.navigate(['/']);
  }
}
