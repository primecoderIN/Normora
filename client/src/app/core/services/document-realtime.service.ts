import { Injectable, OnDestroy, inject } from '@angular/core';
import { HubConnection, HubConnectionBuilder, HubConnectionState } from '@microsoft/signalr';
import { environment } from '@env/environment';
import { RealtimeStateService } from './realtime-state.service';

export interface DocumentStatusChanged {
  documentId: string;
  tenantId: string;
  fileName: string;
  status: 'Uploaded' | 'Processing' | 'Ready' | 'Failed';
}

/**
 * Service managing the real-time SignalR connection to DocumentHub.
 * Handles automatic tenant group re-joining on reconnect and prevents duplicate connections.
 */
@Injectable({ providedIn: 'root' })
export class DocumentRealtimeService implements OnDestroy {
  private readonly realtimeStateService = inject(RealtimeStateService);
  private connection?: HubConnection;
  private activeTenantId: string | null = null;
  private connectingPromise?: Promise<void>;

  async connect(
    tenantId: string,
    onStatusChanged: (event: DocumentStatusChanged) => void,
    onDocumentDeleted?: (documentId: string) => void
  ): Promise<void> {
    if (this.connectingPromise) {
      await this.connectingPromise;
    }

    if (this.connection && this.connection.state !== HubConnectionState.Disconnected) {
      this.connection.off('DocumentStatusChanged');
      this.connection.off('DocumentDeleted');
      this.connection.on('DocumentStatusChanged', onStatusChanged);
      if (onDocumentDeleted) {
        this.connection.on('DocumentDeleted', onDocumentDeleted);
      }

      if (this.activeTenantId !== tenantId && this.connection.state === HubConnectionState.Connected) {
        this.activeTenantId = tenantId;
        await this.connection.invoke('JoinTenant', tenantId);
      }
      return;
    }

    this.activeTenantId = tenantId;

    this.connection = new HubConnectionBuilder()
      .withUrl(`${environment.apiUrl}/hubs/documents`, {
        headers: { 'X-CSRF': '1' },
        withCredentials: true
      })
      .withAutomaticReconnect()
      .build();

    this.connection.on('DocumentStatusChanged', onStatusChanged);
    if (onDocumentDeleted) {
      this.connection.on('DocumentDeleted', onDocumentDeleted);
    }
    this.connection.on('WorkspaceStateUpdated', (snapshot: { dataVersion: number }) => {
      if (snapshot && typeof snapshot.dataVersion === 'number') {
        this.realtimeStateService.handleStateSnapshot(snapshot.dataVersion);
      }
    });

    this.connection.onreconnected(async () => {
      if (this.activeTenantId && this.connection?.state === HubConnectionState.Connected) {
        try {
          await this.connection.invoke('JoinTenant', this.activeTenantId);
        } catch {
          // Will recover on next reconnect or explicit refresh
        }
      }
    });

    this.connectingPromise = (async () => {
      try {
        await this.connection!.start();
        if (this.activeTenantId) {
          await this.connection!.invoke('JoinTenant', this.activeTenantId);
        }
      } finally {
        this.connectingPromise = undefined;
      }
    })();

    await this.connectingPromise;
  }

  async disconnect(): Promise<void> {
    this.activeTenantId = null;
    if (this.connection) {
      const conn = this.connection;
      this.connection = undefined;
      await conn.stop();
    }
  }

  ngOnDestroy(): void {
    void this.disconnect();
  }
}
