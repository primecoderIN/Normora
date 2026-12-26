import { Injectable, inject } from '@angular/core';
import { ApiMessages } from '@core/constants/api-messages';
import { ActionCardDto, MessageCitationDto } from './conversation.service';
import { UserService } from './user.service';
import { environment } from '@env/environment';

export interface StreamOptions {
  conversationId: string;
  question: string;
  limit?: number;
  tenantId?: string | null;
  signal?: AbortSignal;
}

export interface StreamStatusPayload {
  stage: string;
  message: string;
  toolName?: string;
  detail?: string;
}

export interface StreamCitationsPayload {
  assistantMessageId: string;
  sources: MessageCitationDto[];
}

export interface StreamToolStartedPayload {
  toolCallId?: string;
  toolName?: string;
  label?: string;
}

export interface StreamToolCompletedPayload {
  toolCallId: string;
  toolName?: string;
  summary?: string;
  success?: boolean;
  changedData?: boolean;
  structuredData?: unknown;
}

export interface StreamCallbacks {
  onStatus?: (status: StreamStatusPayload) => void;
  onCitations?: (data: StreamCitationsPayload) => void;
  onToolStarted?: (tool: StreamToolStartedPayload) => void;
  onToolCompleted?: (tool: StreamToolCompletedPayload) => void;
  onToken?: (text: string) => void;
  onActionCard?: (card: ActionCardDto) => void;
  onStateSnapshot?: (dataVersion: number) => void;
  onDone?: () => void;
  onError?: (errMessage: string) => void;
}

interface RawSseEvent {
  type?: string;
  stage?: string;
  message?: string;
  toolName?: string;
  detail?: string;
  assistantMessageId?: string;
  sources?: Array<{
    documentId: string;
    documentChunkId?: string;
    fileName: string;
    score: number;
    isOutdated?: boolean;
  }>;
  toolCallId?: string;
  label?: string;
  summary?: string;
  success?: boolean;
  changedData?: boolean;
  structuredData?: unknown;
  text?: string;
  token?: string;
  actionType?: string;
  cardType?: string;
  title?: string;
  description?: string;
  parameters?: Record<string, string>;
  confirmButtonText?: string;
  cancelButtonText?: string;
  approvalId?: string;
  dataVersion?: number;
}

/**
 * Centralized, DRY Server-Sent Events (SSE) streaming service for AI conversational responses.
 * Supports AbortSignal cancellation, CRLF-safe framing, trailing buffer flushes, and state_snapshot events.
 */
@Injectable({ providedIn: 'root' })
export class ConversationStreamService {
  private readonly userService = inject(UserService);
  private readonly baseUrl = `${environment.apiUrl}/api/conversations`;

  async streamMessage(options: StreamOptions, callbacks: StreamCallbacks): Promise<void> {
    const tenantId = options.tenantId || this.userService.activeTenantId() || this.userService.activeTenant()?.tenantId;

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'X-CSRF': '1'
    };
    if (tenantId) {
      headers['X-Tenant-Id'] = tenantId;
    }

    const response = await fetch(`${this.baseUrl}/${options.conversationId}/messages/stream`, {
      method: 'POST',
      headers,
      credentials: 'include',
      signal: options.signal,
      body: JSON.stringify({ question: options.question, limit: options.limit ?? 5 })
    });

    if (!response.ok) {
      if (response.status === 429) {
        throw new Error(ApiMessages.CopilotRateLimited);
      }
      if (response.status === 403) {
        throw new Error(ApiMessages.Forbidden.detail);
      }
      throw new Error(ApiMessages.CopilotStreamFailed);
    }

    const reader = response.body?.getReader();
    if (!reader) {
      throw new Error(ApiMessages.CopilotStreamFailed);
    }

    const decoder = new TextDecoder();
    let buffer = '';

    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const frames = buffer.split(/\r?\n\r?\n/);
        buffer = frames.pop() || '';

        for (const frame of frames) {
          this.processFrame(frame, callbacks);
        }
      }

      // Flush remaining decoder state and any trailing non-delimited frame
      buffer += decoder.decode();
      if (buffer.trim()) {
        this.processFrame(buffer, callbacks);
      }
    } finally {
      try {
        reader.releaseLock();
      } catch {
        // Reader may already be released or errored on abort
      }
    }
  }

  private processFrame(frame: string, callbacks: StreamCallbacks): void {
    const dataLines = frame
      .split(/\r?\n/)
      .filter(line => line.startsWith('data:'))
      .map(line => line.slice(5).trimStart());

    if (dataLines.length === 0) return;

    const jsonStr = dataLines.join('\n').trim();
    if (!jsonStr) return;

    let evt: RawSseEvent;
    try {
      evt = JSON.parse(jsonStr) as RawSseEvent;
    } catch {
      return;
    }

    this.dispatchEvent(evt, callbacks);
  }

  private dispatchEvent(evt: RawSseEvent, callbacks: StreamCallbacks): void {
    switch (evt.type) {
      case 'status':
        callbacks.onStatus?.({
          stage: evt.stage || 'thinking',
          message: evt.message || '',
          toolName: evt.toolName,
          detail: evt.detail
        });
        break;

      case 'citations':
        callbacks.onCitations?.({
          assistantMessageId: evt.assistantMessageId || '',
          sources: (evt.sources ?? []).map(s => ({
            documentId: s.documentId,
            documentChunkId: s.documentChunkId || '',
            fileName: s.fileName,
            score: s.score,
            isOutdated: Boolean(s.isOutdated)
          }))
        });
        break;

      case 'tool_started':
        callbacks.onToolStarted?.({
          toolCallId: evt.toolCallId,
          toolName: evt.toolName,
          label: evt.label
        });
        break;

      case 'tool_completed':
      case 'tool_finished':
        callbacks.onToolCompleted?.({
          toolCallId: evt.toolCallId || '',
          toolName: evt.toolName,
          summary: evt.summary,
          success: evt.success !== undefined ? evt.success : true,
          changedData: evt.changedData,
          structuredData: evt.structuredData
        });
        break;

      case 'state_snapshot':
        if (typeof evt.dataVersion === 'number') {
          callbacks.onStateSnapshot?.(evt.dataVersion);
        }
        break;

      case 'token':
      case 'text':
        callbacks.onToken?.(evt.text || evt.token || '');
        break;

      case 'action_card':
        callbacks.onActionCard?.({
          actionType: evt.actionType || '',
          cardType: evt.cardType || evt.actionType,
          title: evt.title || '',
          description: evt.description || '',
          parameters: evt.parameters || {},
          confirmButtonText: evt.confirmButtonText,
          cancelButtonText: evt.cancelButtonText,
          approvalId: evt.approvalId
        });
        break;

      case 'done':
      case 'finished':
        callbacks.onDone?.();
        break;

      case 'error':
        callbacks.onError?.(evt.message || ApiMessages.ServerError.detail);
        break;
    }
  }
}
