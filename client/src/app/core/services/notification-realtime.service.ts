import { Injectable, OnDestroy } from '@angular/core';
import { HubConnection, HubConnectionBuilder, HubConnectionState } from '@microsoft/signalr';
import { environment } from '@env/environment';
import { Subject } from 'rxjs';

export interface NotificationEvent {
  id: string;
  type: string;
  message: string;
  tenantName: string;
}

/**
 * Service managing real-time notifications via SignalR (e.g. employee invitations).
 */
@Injectable({ providedIn: 'root' })
export class NotificationRealtimeService implements OnDestroy {
  private connection?: HubConnection;

  private readonly invitationReceivedSource = new Subject<NotificationEvent>();
  /** Stream of incoming user invitations pushed from the server */
  readonly invitationReceived$ = this.invitationReceivedSource.asObservable();

  async connect(): Promise<void> {
    if (this.connection && this.connection.state !== HubConnectionState.Disconnected) {
      return;
    }

    this.connection = new HubConnectionBuilder()
      .withUrl(`${environment.apiUrl}/hubs/notifications`, {
        headers: { 'X-CSRF': '1' },
        withCredentials: true
      })
      .withAutomaticReconnect()
      .build();

    this.connection.on('ReceiveInvitation', (event: NotificationEvent) => {
      this.invitationReceivedSource.next(event);
    });

    try {
      await this.connection.start();
    } catch {
      // Non-critical background hub connection; automatic retry/next navigation recovers
      this.connection = undefined;
    }
  }

  async disconnect(): Promise<void> {
    if (this.connection) {
      const conn = this.connection;
      this.connection = undefined;
      await conn.stop();
    }
  }

  ngOnDestroy(): void {
    this.invitationReceivedSource.complete();
    void this.disconnect();
  }
}
