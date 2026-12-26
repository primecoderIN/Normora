import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FastButtonComponent, FastIconComponent, FastUiToastService } from '@primecoderin/fast-ui-angular';
import { Mail } from 'lucide';
import { ApiMessages } from '@core/constants/api-messages';
import { InvitationService } from '@core/services/invitation.service';
import { UserService } from '@core/services/user.service';

/**
 * Shared banner displayed in workspace layouts when the authenticated user has pending workspace invitations.
 */
@Component({
  selector: 'app-pending-invitations-banner',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FastButtonComponent, FastIconComponent],
  template: `
    @if (invites().length > 0) {
      <div class="bg-linear-to-r from-primary-600 to-indigo-700 rounded-xl p-3.5 mb-5 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-md shadow-primary-500/20 border border-primary-500/40">
        <div class="flex items-center gap-3">
          <div class="w-8 h-8 rounded-lg bg-white/20 flex items-center justify-center shrink-0">
            <fast-icon [icon]="mailIcon" className="w-4 h-4 text-white" />
          </div>
          <div>
            <div class="font-bold text-xs sm:text-sm">Pending Workspace Invitations</div>
            <div class="text-[11px] text-white/85">
              You have been invited to join {{ invites().length }} workspace{{ invites().length === 1 ? '' : 's' }}.
            </div>
          </div>
        </div>
        <div class="flex gap-2 flex-wrap self-start sm:self-auto">
          @for (invite of invites(); track invite.token) {
            <div class="flex gap-1.5">
              <fast-button
                variant="outline"
                size="small"
                [disabled]="isProcessing()"
                className="bg-white! text-primary-700! border-white! hover:bg-primary-50!"
                (clicked)="acceptInvite(invite.token)"
              >
                Join {{ invite.tenantName }}
              </fast-button>
              <fast-button
                variant="outline"
                size="small"
                [disabled]="isProcessing()"
                className="bg-transparent! text-white! border-white/35! hover:bg-white/10!"
                (clicked)="rejectInvite(invite.token)"
              >
                Decline
              </fast-button>
            </div>
          }
        </div>
      </div>
    }
  `,
})
export class PendingInvitationsBannerComponent {
  private readonly destroyRef = inject(DestroyRef);
  private readonly userService = inject(UserService);
  private readonly invitationService = inject(InvitationService);
  private readonly toastService = inject(FastUiToastService);

  protected readonly mailIcon = Mail;
  protected readonly isProcessing = signal(false);
  protected readonly invites = computed(() => this.userService.currentUser()?.pendingInvitations ?? []);

  acceptInvite(token: string): void {
    if (this.isProcessing()) return;
    this.isProcessing.set(true);

    this.invitationService
      .acceptInvitation(token)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.toastService.success(
            `${ApiMessages.InvitationAccepted.summary}: ${ApiMessages.InvitationAccepted.detail}`
          );
          this.userService
            .refreshMe()
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe(() => this.isProcessing.set(false));
        },
        error: (err: { error?: { message?: string } }) => {
          this.toastService.error(
            `${ApiMessages.InvitationAcceptFailed.summary}: ${err.error?.message || ApiMessages.InvitationAcceptFailed.detail}`
          );
          this.isProcessing.set(false);
        },
      });
  }

  rejectInvite(token: string): void {
    if (this.isProcessing()) return;
    this.isProcessing.set(true);

    this.invitationService
      .rejectInvitation(token)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.toastService.info(
            `${ApiMessages.InvitationRejected.summary}: ${ApiMessages.InvitationRejected.detail}`
          );
          this.userService
            .refreshMe()
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe(() => this.isProcessing.set(false));
        },
        error: (err: { error?: { message?: string } }) => {
          this.toastService.error(
            `${ApiMessages.InvitationRejectFailed.summary}: ${err.error?.message || ApiMessages.InvitationRejectFailed.detail}`
          );
          this.isProcessing.set(false);
        },
      });
  }
}
