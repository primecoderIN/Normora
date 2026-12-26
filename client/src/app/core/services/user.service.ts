import { Injectable, inject, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '@env/environment';
import { Observable, catchError, of, tap, shareReplay } from 'rxjs';
import { ApiResponse } from '../models/api-response.model';
import { ApiMessages } from '@core/constants/api-messages';
import { StorageKeys } from '@core/constants/storage-keys';

export interface UserTenantMembership {
  tenantId: string;
  tenantName: string;
  tenantSlug: string;
  role: 'admin' | 'employee';
  isPersonal: boolean;
}

export interface PendingInvitation {
  token: string;
  tenantName: string;
}

export interface CurrentUser {
  id: string;
  email: string;
  displayName: string;
  memberships: UserTenantMembership[];
  pendingInvitations: PendingInvitation[];
  createdAt: string;
}

/**
 * Service managing user identity, tenant memberships, and active workspace state via Angular Signals.
 */
@Injectable({
  providedIn: 'root'
})
export class UserService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/api/users`;

  /** Authenticated user profile and memberships signal */
  public readonly currentUser = signal<CurrentUser | null>(null);

  /** Currently selected tenant workspace ID */
  public readonly activeTenantId = signal<string | null>(null);

  /** Active tenant membership computed reactively from activeTenantId or default */
  public readonly activeTenant = computed(() => {
    const user = this.currentUser();
    if (!user) return null;
    const activeId = this.activeTenantId();
    return user.memberships.find(m => m.tenantId === activeId) || user.memberships[0] || null;
  });

  /** Indicates whether the active workspace is the user's personal private space */
  public readonly isPersonalWorkspace = computed(() => this.activeTenant()?.isPersonal ?? false);

  /** Display name of the active workspace */
  public readonly activeTenantName = computed(() => this.activeTenant()?.tenantName || 'your organization');

  private meRequest$?: Observable<ApiResponse<CurrentUser>>;

  /** Sets the active workspace tenant ID and synchronizes sessionStorage for CopilotKit headers. */
  public setActiveTenant(tenantId: string | null): void {
    this.activeTenantId.set(tenantId);
    if (typeof sessionStorage !== 'undefined') {
      try {
        if (tenantId) {
          sessionStorage.setItem(StorageKeys.TenantId, tenantId);
        } else {
          sessionStorage.removeItem(StorageKeys.TenantId);
        }
      } catch {
        // Ignore storage restrictions
      }
    }
  }

  /** Clears cached user profile and active tenant context (e.g. on 401 session expiry or logout). */
  public clear(): void {
    this.currentUser.set(null);
    this.setActiveTenant(null);
    this.meRequest$ = undefined;
  }

  /** Forces a fresh `/api/users/me` fetch (e.g. after accepting an invite or creating a workspace). */
  public refreshMe(): Observable<ApiResponse<CurrentUser>> {
    this.currentUser.set(null);
    this.meRequest$ = undefined;
    return this.getMe();
  }

  /**
   * Retrieves the current user profile, deduplicating concurrent calls via shareReplay(1)
   * and clearing the cached observable on failure so subsequent retries succeed.
   */
  public getMe(): Observable<ApiResponse<CurrentUser>> {
    if (this.currentUser()) {
      return of({ success: true, message: '', data: this.currentUser()! });
    }

    if (!this.meRequest$) {
      this.meRequest$ = this.http.get<ApiResponse<CurrentUser>>(`${this.apiUrl}/me`).pipe(
        tap(response => {
          if (response.success && response.data) {
            this.currentUser.set(response.data);
            if (!this.activeTenantId() && response.data.memberships.length > 0) {
              const defaultWorkspace =
                response.data.memberships.find(m => !m.isPersonal) || response.data.memberships[0];
              this.setActiveTenant(defaultWorkspace.tenantId);
            }
          } else {
            this.meRequest$ = undefined;
          }
        }),
        catchError(() => {
          this.meRequest$ = undefined;
          return of({
            success: false,
            message: ApiMessages.ProfileLoadFailed,
            data: null as unknown as CurrentUser
          });
        }),
        shareReplay(1)
      );
    }
    return this.meRequest$;
  }
}
