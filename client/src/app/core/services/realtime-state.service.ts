import { Injectable, OnDestroy, signal } from '@angular/core';
import * as signalR from '@microsoft/signalr';
import { environment } from '@env/environment';

export interface WorkspaceStateSnapshot {
  tenantId: string;
  dataVersion: number;
  mutationSource: string;
  timestamp: string;
}

/**
 * Service managing real-time workspace state synchronization.
 * Listens to SignalR events and SSE state snapshots to maintain a reactive dataVersion Signal.
 */
@Injectable({ providedIn: 'root' })
export class RealtimeStateService implements OnDestroy {
  private hubConnection: signalR.HubConnection | null = null;
  private activeTenantId: string | null = null;

  /** Reactive signal containing the current workspace data version. */
  public readonly dataVersion = signal<number>(1);
  public readonly lastMutationSource = signal<string>('initial');

  public startConnection(tenantId: string): void {
    if (this.hubConnection && this.hubConnection.state !== signalR.HubConnectionState.Disconnected) {
      if (this.activeTenantId !== tenantId && this.hubConnection.state === signalR.HubConnectionState.Connected) {
        this.activeTenantId = tenantId;
        void this.hubConnection.invoke('JoinTenant', tenantId).catch(() => void 0);
      }
      return;
    }

    this.activeTenantId = tenantId;
    this.hubConnection = new signalR.HubConnectionBuilder()
      .withUrl(`${environment.apiUrl}/hubs/documents`, {
        headers: { 'X-CSRF': '1' },
        withCredentials: true
      })
      .withAutomaticReconnect()
      .build();

    this.hubConnection.on('WorkspaceStateUpdated', (snapshot: WorkspaceStateSnapshot) => {
      if (snapshot.dataVersion > this.dataVersion()) {
        this.dataVersion.set(snapshot.dataVersion);
        this.lastMutationSource.set(snapshot.mutationSource);
      }
    });

    this.hubConnection.onreconnected(() => {
      if (this.activeTenantId && this.hubConnection?.state === signalR.HubConnectionState.Connected) {
        void this.hubConnection.invoke('JoinTenant', this.activeTenantId).catch(() => void 0);
      }
    });

    this.hubConnection
      .start()
      .then(() => {
        if (this.activeTenantId) {
          return this.hubConnection?.invoke('JoinTenant', this.activeTenantId);
        }
        return undefined;
      })
      .catch(() => {
        this.hubConnection = null;
      });
  }

  public stopConnection(): void {
    this.activeTenantId = null;
    if (this.hubConnection) {
      const conn = this.hubConnection;
      this.hubConnection = null;
      void conn.stop();
    }
  }

  /** Called when an SSE stream delivers a state_snapshot event during agent dialogue. */
  public handleStateSnapshot(version: number): void {
    if (version > this.dataVersion()) {
      this.dataVersion.set(version);
      this.lastMutationSource.set('agent_stream');
    }
  }

  /** Triggers a local increment to notify all watching components that state was mutated. */
  public notifyDataChanged(): void {
    this.dataVersion.update(v => v + 1);
    this.lastMutationSource.set('local_mutation');
  }

  ngOnDestroy(): void {
    this.stopConnection();
  }
}
