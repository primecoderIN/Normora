import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, input } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { ButtonSize, ButtonVariant, FastButtonComponent } from '@primecoderin/fast-ui-angular';
import { ArrowRight } from 'lucide';
import { AuthService } from '@core/services/auth.service';
import { UserService } from '@core/services/user.service';
import { resolveDefaultWorkspaceRoute } from '@core/utils/workspace-navigation.utils';

/**
 * Session-aware CTA button shared across public marketing pages.
 * Routes signed-in users directly into their active workspace and initiates BFF login when signed out.
 */
@Component({
  selector: 'app-public-session-action',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FastButtonComponent],
  template: `
    <fast-button
      [variant]="variant()"
      [size]="size()"
      [trailingIcon]="showArrow() ? arrowRightIcon : null"
      [className]="className()"
      (clicked)="handleAction()"
    >
      {{ isSignedIn() ? signedInLabel() : signedOutLabel() }}
    </fast-button>
  `,
})
export class PublicSessionActionComponent {
  private readonly destroyRef = inject(DestroyRef);
  private readonly authService = inject(AuthService);
  private readonly userService = inject(UserService);
  private readonly router = inject(Router);

  protected readonly arrowRightIcon = ArrowRight;

  signedOutLabel = input<string>('Sign in');
  signedInLabel = input<string>('Open Workspace');
  variant = input<ButtonVariant>('primary');
  size = input<ButtonSize>('small');
  showArrow = input<boolean>(false);
  className = input<string>('');

  readonly isSignedIn = computed(
    () => this.authService.isAuthenticatedSignal() || Boolean(this.userService.currentUser())
  );

  handleAction(): void {
    if (!this.isSignedIn()) {
      this.authService.login();
      return;
    }

    const user = this.userService.currentUser();
    if (user) {
      void this.router.navigateByUrl(resolveDefaultWorkspaceRoute(user, this.userService.activeTenant()));
      return;
    }

    // Session cookie is valid but user profile has not finished loading yet
    this.userService
      .getMe()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(res => {
        if (res.success && res.data) {
          void this.router.navigateByUrl(resolveDefaultWorkspaceRoute(res.data, this.userService.activeTenant()));
        } else {
          this.authService.login();
        }
      });
  }
}
