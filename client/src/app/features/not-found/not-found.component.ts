import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { Router } from '@angular/router';
import { FastButtonComponent } from '@primecoderin/fast-ui-angular';
import { Home } from 'lucide';
import { AppRoutes } from '@core/constants/app-routes';
import { UserService } from '@core/services/user.service';
import { resolveDefaultWorkspaceRoute, resolveWorkspaceHomeLabel } from '@core/utils/workspace-navigation.utils';

/**
 * 404 Not Found error view shown for unmapped or unauthorized resource routes.
 */
@Component({
  selector: 'app-not-found',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FastButtonComponent],
  template: `
    <main class="min-h-screen bg-white dark:bg-slate-950 flex flex-col items-center justify-center p-4 relative overflow-hidden transition-colors duration-200">
      <div class="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-200 h-200 bg-indigo-500/10 dark:bg-indigo-500/5 rounded-full blur-[100px] -z-10 pointer-events-none"></div>

      <div class="text-center z-10 max-w-lg mx-auto">
        <h1 class="text-8xl sm:text-9xl font-extrabold text-transparent bg-clip-text bg-linear-to-r from-indigo-600 to-purple-600 dark:from-indigo-400 dark:to-purple-400 mb-4">
          404
        </h1>

        <h2 class="text-2xl md:text-3xl font-bold text-slate-800 dark:text-slate-100 mb-4 tracking-tight">
          Page Not Found
        </h2>

        <p class="text-sm sm:text-base text-slate-500 dark:text-slate-400 mb-8">
          Sorry, we couldn't find the page you're looking for. It might have been moved, deleted, or never existed.
        </p>

        <fast-button
          variant="primary"
          size="large"
          [icon]="homeIcon"
          className="shadow-lg hover:shadow-xl transition-shadow"
          (clicked)="returnHome()"
        >
          {{ actionLabel() }}
        </fast-button>
      </div>

      <div class="absolute bottom-8 text-slate-400 dark:text-slate-600 font-semibold tracking-widest uppercase text-xs">
        Normora
      </div>
    </main>
  `,
})
export class NotFoundComponent {
  private readonly router = inject(Router);
  private readonly userService = inject(UserService);

  protected readonly homeIcon = Home;

  protected readonly actionLabel = computed(() => {
    const user = this.userService.currentUser();
    return user
      ? resolveWorkspaceHomeLabel(user, this.userService.activeTenant())
      : 'Return to Normora';
  });

  returnHome(): void {
    const user = this.userService.currentUser();
    if (user) {
      void this.router.navigateByUrl(resolveDefaultWorkspaceRoute(user, this.userService.activeTenant()));
      return;
    }
    void this.router.navigate([AppRoutes.Login]);
  }
}
