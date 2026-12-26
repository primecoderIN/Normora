import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import {
  FastAlertComponent,
  FastButtonComponent,
  FastCardComponent,
  FastIconComponent,
  FastIconTileComponent,
} from '@primecoderin/fast-ui-angular';
import { FastFormTextFieldComponent } from '@primecoderin/fast-ui-angular/forms';
import { ArrowRight, Building2, FileText, Mail, ShieldCheck, Sparkles, Users } from 'lucide';
import { TenantService } from '@core/services/tenant.service';
import { AuthService } from '@core/services/auth.service';
import { UserService } from '@core/services/user.service';
import { InvitationService } from '@core/services/invitation.service';
import { BrandMarkComponent } from '@shared/components/brand-mark/brand-mark.component';

@Component({
  selector: 'app-onboarding',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    FastAlertComponent,
    FastButtonComponent,
    FastCardComponent,
    FastFormTextFieldComponent,
    FastIconComponent,
    FastIconTileComponent,
    BrandMarkComponent,
  ],
  template: `
    <div class="min-h-screen bg-[#fafcff] dark:bg-slate-950 flex relative overflow-hidden">
      <!-- Background decorators -->
      <div class="absolute -top-40 -left-40 w-180 h-180 bg-primary-500/20 rounded-full blur-[100px] opacity-50 pointer-events-none"></div>
      <div class="absolute -bottom-40 -right-40 w-140 h-140 bg-purple-500/20 rounded-full blur-[80px] opacity-40 pointer-events-none"></div>

      <!-- Left branding panel -->
      <div class="hidden lg:flex flex-col justify-between w-96 flex-none bg-slate-950 text-white p-8 relative overflow-hidden border-r border-white/10">
        <!-- Panel decorators -->
        <div class="absolute top-0 right-0 w-56 h-56 bg-primary-600/20 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 pointer-events-none"></div>
        <div class="absolute bottom-0 left-0 w-44 h-44 bg-blue-600/10 rounded-full blur-3xl translate-y-1/2 -translate-x-1/2 pointer-events-none"></div>

        <!-- Logo -->
        <div class="relative z-10 flex items-center gap-3">
          <app-brand-mark sizeClass="size-9" />
          <div>
            <div class="font-extrabold text-base leading-tight">Normora</div>
            <div class="text-xs text-slate-400">Your Knowledge Workspace</div>
          </div>
        </div>

        <!-- Hero text -->
        <div class="relative z-10 space-y-5">
          <div>
            <h2 class="text-2xl font-black leading-tight tracking-tight mb-2.5">
              Your team's knowledge,<br/>always within reach.
            </h2>
            <p class="text-slate-400 text-xs sm:text-sm leading-relaxed m-0">
              Create a workspace to instantly surface company policies, documents, and answers — powered by AI.
            </p>
          </div>

          <!-- Feature list -->
          <ul class="space-y-3 list-none p-0 m-0">
            @for (feature of features; track feature.label) {
              <li class="flex items-start gap-3">
                <div class="flex items-center justify-center flex-none w-7 h-7 bg-primary-600/20 border border-primary-500/30 rounded-lg mt-0.5 text-primary-400">
                  <fast-icon [icon]="feature.icon" className="w-4 h-4" />
                </div>
                <div>
                  <div class="text-sm font-semibold text-white">{{ feature.label }}</div>
                  <div class="text-xs text-slate-400 mt-0.5">{{ feature.description }}</div>
                </div>
              </li>
            }
          </ul>
        </div>

        <!-- Footer -->
        <div class="relative z-10 text-xs text-slate-500">© 2026 Normora. All rights reserved.</div>
      </div>

      <!-- Right content panel -->
      <div class="flex-1 flex flex-col items-center justify-center p-5 sm:p-6 relative z-10">

        <!-- Mobile logo -->
        <div class="lg:hidden flex items-center gap-2 mb-6">
          <app-brand-mark sizeClass="size-8" />
          <span class="font-extrabold text-slate-900 dark:text-white">Normora</span>
        </div>

        <div class="w-full max-w-md space-y-4 page-enter">

          <!-- Pending invitations card -->
          @if (pendingInvitations().length > 0) {
            <fast-card variant="elevated" padding="none" className="bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 shadow-lg overflow-hidden">
              <div class="px-6 pt-6 pb-5">
                <div class="flex items-center gap-3 mb-4">
                  <fast-icon-tile [icon]="mailIcon" tone="brand" size="medium" />
                  <div>
                    <h2 class="text-base font-bold text-slate-900 dark:text-white m-0">You've been invited!</h2>
                    <p class="text-xs text-slate-500 dark:text-slate-400 m-0">Accept to join your team's workspace</p>
                  </div>
                </div>

                <div class="space-y-2.5">
                  @for (invite of pendingInvitations(); track invite.token) {
                    <div class="flex items-center justify-between gap-3 p-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl hover:border-primary-300 dark:hover:border-primary-700 transition-colors">
                      <div class="flex items-center gap-2.5 min-w-0">
                        <div class="flex items-center justify-center flex-none w-8 h-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg shadow-xs text-slate-500 dark:text-slate-400">
                          <fast-icon [icon]="buildingIcon" className="w-4 h-4" />
                        </div>
                        <span class="font-semibold text-slate-900 dark:text-white text-sm truncate">{{ invite.tenantName }}</span>
                      </div>
                      <div class="flex items-center gap-1.5 shrink-0">
                        <fast-button
                          variant="primary"
                          size="small"
                          [isLoading]="isAccepting() && acceptingToken() === invite.token"
                          [disabled]="isAccepting()"
                          (clicked)="acceptInvite(invite.token)"
                        >
                          Accept & Join
                        </fast-button>
                        <fast-button
                          variant="outline"
                          size="small"
                          [disabled]="isAccepting()"
                          (clicked)="rejectInvite(invite.token)"
                        >
                          Decline
                        </fast-button>
                      </div>
                    </div>
                  }
                </div>

                @if (acceptError()) {
                  <div class="mt-3">
                    <fast-alert tone="error" [description]="acceptError()" />
                  </div>
                }
              </div>

              <div class="px-6 py-3 bg-slate-50 dark:bg-slate-950 border-t border-slate-100 dark:border-slate-800 text-center">
                <fast-button
                  variant="subtle"
                  size="small"
                  (clicked)="showCreateForm.set(!showCreateForm())"
                >
                  {{ showCreateForm() ? '← Hide workspace form' : 'Or create a new workspace →' }}
                </fast-button>
              </div>
            </fast-card>
          }

          <!-- Create workspace card -->
          @if (pendingInvitations().length === 0 || showCreateForm()) {
            <fast-card variant="elevated" padding="none" className="bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 shadow-lg overflow-hidden">
              <div class="p-6">
                <div class="flex items-center gap-3 mb-5">
                  <fast-icon-tile [icon]="buildingIcon" tone="brand" size="medium" />
                  <div>
                    <h1 class="text-base font-bold text-slate-900 dark:text-white m-0">Create a workspace</h1>
                    <p class="text-xs text-slate-500 dark:text-slate-400 m-0">Set up your organization in seconds</p>
                  </div>
                </div>

                <form [formGroup]="onboardingForm" (ngSubmit)="onSubmit()" class="space-y-4">
                  @if (error()) {
                    <fast-alert tone="error" [description]="error()" />
                  }

                  <fast-form-text-field
                    formControlName="name"
                    label="Organization name"
                    placeholder="Acme Corp"
                    size="small"
                    [required]="true"
                  />

                  <div class="space-y-1">
                    <label for="slug" class="block text-xs font-semibold text-slate-700 dark:text-slate-200">Workspace URL</label>
                    <div class="flex items-center h-8 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-md overflow-hidden focus-within:border-primary-500 focus-within:ring-2 focus-within:ring-primary-500/20 transition-all">
                      <span class="flex items-center h-full px-2.5 text-slate-400 text-xs border-r border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 whitespace-nowrap select-none">normora.com/</span>
                      <input
                        id="slug"
                        type="text"
                        formControlName="slug"
                        placeholder="acme-corp"
                        class="flex-1 h-full px-2.5 bg-transparent text-xs text-slate-900 dark:text-white placeholder:text-slate-400 outline-none! border-none! focus:outline-none! focus:border-transparent! focus:ring-0!"
                      />
                    </div>
                    <p class="text-[11px] text-slate-400 m-0">Use lowercase letters, numbers, and hyphens only.</p>
                  </div>

                  <fast-button
                    type="submit"
                    variant="primary"
                    size="medium"
                    [fullWidth]="true"
                    [icon]="arrowRightIcon"
                    [isLoading]="isLoading()"
                    [disabled]="onboardingForm.invalid || isLoading()"
                  >
                    Create workspace
                  </fast-button>
                </form>
              </div>
            </fast-card>
          }

          <!-- Sign out -->
          <div class="text-center">
            <fast-button variant="subtle" size="small" (clicked)="logout()">
              Sign out
            </fast-button>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class OnboardingComponent {
  private fb = inject(FormBuilder);
  private tenantService = inject(TenantService);
  private router = inject(Router);
  private authService = inject(AuthService);
  private userService = inject(UserService);
  private invitationService = inject(InvitationService);

  protected readonly mailIcon = Mail;
  protected readonly buildingIcon = Building2;
  protected readonly arrowRightIcon = ArrowRight;

  onboardingForm: FormGroup = this.fb.group({
    name: ['', [Validators.required, Validators.minLength(3)]],
    slug: ['', [Validators.required, Validators.pattern(/^[a-z0-9-]+$/)]],
  });

  isLoading = signal(false);
  error = signal('');

  pendingInvitations = signal(this.userService.currentUser()?.pendingInvitations || []);
  showCreateForm = signal(false);
  isAccepting = signal(false);
  acceptingToken = signal<string | null>(null);
  acceptError = signal('');

  /** Feature list shown in the left branding panel */
  features = [
    { icon: Sparkles, label: 'AI-powered Q&A', description: 'Get instant, cited answers from company documents.' },
    { icon: FileText, label: 'Smart knowledge base', description: 'Upload policies, handbooks, and SOPs in any format.' },
    { icon: Users, label: 'Role-based access', description: 'Employers manage. Employees query. Everyone stays in sync.' },
    { icon: ShieldCheck, label: 'Secure by design', description: 'Scoped document access with department-level permissions.' },
  ];

  constructor() {
    this.onboardingForm.get('name')?.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.autoSlug());
  }

  /** Auto-generate the slug from the organization name */
  autoSlug() {
    // Regex Slug Generation:
    // Transforms company name into a URL-safe lowercase slug:
    // 1. Strips non-alphanumeric characters.
    // 2. Collapses whitespace into single dashes.
    // 3. Emits without re-triggering form value changes.
    const name = this.onboardingForm.get('name')?.value ?? '';
    const slug = name
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-');
    this.onboardingForm.get('slug')?.setValue(slug, { emitEvent: false });
  }

  logout() {
    this.authService.logout();
  }

  // Process the acceptance of a workspace invitation and redirect the user to the employee portal on success
  acceptInvite(token: string) {
    // Invitation Acceptance from Onboarding:
    // If the authenticated user has pending invitations to an existing company workspace,
    // they can accept directly from the onboarding screen instead of creating an empty workspace.
    this.isAccepting.set(true);
    this.acceptingToken.set(token);
    this.acceptError.set('');

    this.invitationService.acceptInvitation(token).subscribe({
      next: () => {
        window.location.href = '/employee/ask';
      },
      error: (err: { error?: { message?: string } }) => {
        this.acceptError.set(err.error?.message || 'Failed to accept invitation');
        this.isAccepting.set(false);
        this.acceptingToken.set(null);
      }
    });
  }

  rejectInvite(token: string) {
    this.isAccepting.set(true);
    this.acceptingToken.set(token);
    this.acceptError.set('');

    this.invitationService.rejectInvitation(token).subscribe({
      next: () => {
        window.location.reload();
      },
      error: (err: { error?: { message?: string } }) => {
        this.acceptError.set(err.error?.message || 'Failed to reject invitation');
        this.isAccepting.set(false);
        this.acceptingToken.set(null);
      }
    });
  }

  // Submit the form to create a new workspace and route the newly minted admin to their employer dashboard
  onSubmit() {
    // New Workspace Organization Creation:
    // Issues POST /api/tenants to CreateTenantCommandHandler which:
    // 1. Enforces slug uniqueness across all organizations.
    // 2. Establishes the caller as TenantRole.Admin.
    // 3. Initializes default Free tier quota boundaries in TenantPlans.
    // 4. Redirects to `/app/workspaces/{slug}/employer/dashboard`.
    if (this.onboardingForm.invalid) return;

    this.isLoading.set(true);
    this.error.set('');

    const payload = this.onboardingForm.value;

    this.tenantService.createTenant(payload).subscribe({
      next: (res: { data?: { slug?: string } }) => {
        // Use the slug returned from API if available, otherwise the one from payload
        const slug = res?.data?.slug || payload.slug;
        window.location.href = `/app/workspaces/${slug}/employer/dashboard`;
      },
      error: (err: { error?: { message?: string } }) => {
        this.error.set(err.error?.message || 'Failed to create organization');
        this.isLoading.set(false);
      },
    });
  }
}
