import { Injectable, PLATFORM_ID, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, catchError, map, of } from 'rxjs';
import { environment } from '@env/environment';
import { StorageKeys } from '@core/constants/storage-keys';

export interface BffClaim {
  type: string;
  value: string;
}

/**
 * Service managing user authentication state, Duende BFF session checks,
 * and secure redirects to Keycloak OpenID Connect flows.
 */
@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly isBrowser = isPlatformBrowser(this.platformId);

  private readonly authStatus = new BehaviorSubject<boolean | null>(null);
  public readonly isAuthenticated$ = this.authStatus.asObservable();

  /** Reactive Angular Signal mirrored from BFF auth status for OnPush consumers. */
  public readonly isAuthenticatedSignal = signal<boolean>(false);

  public get isAuthenticated(): boolean {
    return this.authStatus.value === true;
  }

  // Stores the BFF anti-forgery logout URL containing the session ID (sid) parameter
  private logoutUrl: string | null = null;

  /**
   * Queries the BFF `/bff/user` endpoint to verify active cookie session claims.
   * Under the Duende BFF architecture, browser JavaScript never stores or inspects JWT access tokens.
   */
  public checkAuth(): Observable<boolean> {
    return this.http.get<BffClaim[]>('/bff/user').pipe(
      map(claims => {
        const isAuth = Array.isArray(claims) && claims.length > 0;
        this.authStatus.next(isAuth);
        this.isAuthenticatedSignal.set(isAuth);

        if (isAuth) {
          const logoutClaim = claims.find(c => c.type === 'bff:logout_url');
          this.logoutUrl = logoutClaim?.value ?? '/bff/logout';
        } else {
          this.logoutUrl = null;
        }

        return isAuth;
      }),
      catchError(() => {
        this.resetAuthState();
        return of(false);
      })
    );
  }

  /** Clears local reactive auth state when a session expires (401) or check fails. */
  public resetAuthState(): void {
    this.authStatus.next(false);
    this.isAuthenticatedSignal.set(false);
    this.logoutUrl = null;
  }

  /** Redirects browser to initiate the OIDC challenge via Duende BFF. */
  public login(): void {
    if (!this.isBrowser) return;
    window.location.href = '/bff/login';
  }

  /** Cleans up local session state and redirects to Keycloak's end_session endpoint. */
  public logout(): void {
    this.resetAuthState();
    if (!this.isBrowser) return;
    try {
      sessionStorage.removeItem(StorageKeys.TenantId);
    } catch {
      // Ignore storage access restrictions
    }
    window.location.href = this.logoutUrl ?? '/bff/logout';
  }

  /** Redirects to the configured OIDC account management console. */
  public manageAccount(): void {
    if (!this.isBrowser) return;
    const baseUrl = (environment.keycloakUrl || '').replace(/\/+$/, '');
    window.location.href = `${baseUrl}/realms/normora/account/`;
  }
}
