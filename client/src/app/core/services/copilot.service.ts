import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { Params } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { ApiMessages } from '@core/constants/api-messages';
import { createAssistantStreamSession, LiveStreamStatus } from '@core/utils/conversation-stream.reducer';
import { ConversationService, ConversationDto, MessageDto } from './conversation.service';
import { UserService } from './user.service';
import { WorkspaceRouteService } from './workspace-route.service';
import { RealtimeStateService } from './realtime-state.service';
import {
  CopilotContextService,
  PersonaId,
  AgentPersona,
  AGENT_PERSONAS,
  CopilotContext,
} from './copilot-context.service';
import { ConversationStreamService } from './conversation-stream.service';

export type { PersonaId, AgentPersona, CopilotContext } from './copilot-context.service';
export { AGENT_PERSONAS } from './copilot-context.service';
export type AgentLiveStatus = LiveStreamStatus;

/**
 * Service managing state and orchestrating SSE streaming for the omnipresent Copilot sidebar.
 * Delegates SSE turn reduction to createAssistantStreamSession for DRY consistency with full-page Conversations.
 */
@Injectable({
  providedIn: 'root'
})
export class CopilotService {
  private readonly conversationService = inject(ConversationService);
  private readonly userService = inject(UserService);
  private readonly realtimeStateService = inject(RealtimeStateService);
  private readonly workspaceRouteService = inject(WorkspaceRouteService);
  private readonly contextService = inject(CopilotContextService);
  private readonly streamService = inject(ConversationStreamService);

  private activeStreamAbort?: AbortController;
  private selectRequestVersion = 0;
  private lastWorkspaceId: string | null = null;

  readonly isOpen = signal<boolean>(false);
  readonly isExpanded = signal<boolean>(false);
  readonly showHistoryPane = signal<boolean>(false);
  readonly isSending = signal<boolean>(false);
  readonly currentLiveStatus = signal<AgentLiveStatus | null>(null);
  readonly isLoadingHistory = signal<boolean>(false);
  readonly activeConversationId = signal<string | null>(null);
  readonly conversations = signal<ConversationDto[]>([]);
  readonly messages = signal<MessageDto[]>([]);
  readonly error = signal<string | null>(null);
  readonly modalActuation = signal<string | null>(null);

  readonly currentRoute = this.contextService.currentRoute;
  readonly activePersonaId = this.contextService.activePersonaId;
  readonly personas = this.contextService.personas;
  readonly activePersona = this.contextService.activePersona;
  readonly activeContext = this.contextService.activeContext;

  readonly isFullPageConversation = computed<boolean>(() =>
    this.currentRoute().includes('/conversations')
  );

  constructor() {
    effect(() => {
      const tenantId = this.userService.activeTenantId();
      if (this.lastWorkspaceId !== null && tenantId !== this.lastWorkspaceId) {
        this.abortActiveStream();
        this.conversations.set([]);
        this.resetConversation();
      }
      this.lastWorkspaceId = tenantId;
    });
  }

  setPersona(id: PersonaId): void {
    this.contextService.setPersona(id);
  }

  toggle(): void {
    this.isOpen.update(v => !v);
    if (this.isOpen() && this.conversations().length === 0) {
      void this.loadConversations();
    }
  }

  open(): void {
    this.isOpen.set(true);
    if (this.conversations().length === 0) {
      void this.loadConversations();
    }
  }

  openExpanded(): void {
    this.isOpen.set(true);
    this.isExpanded.set(true);
    void this.loadConversations();
  }

  toggleExpanded(): void {
    this.isExpanded.update(v => !v);
  }

  toggleHistoryPane(): void {
    this.showHistoryPane.update(v => !v);
  }

  close(): void {
    this.isOpen.set(false);
  }

  abortActiveStream(): void {
    if (this.activeStreamAbort) {
      this.activeStreamAbort.abort();
      this.activeStreamAbort = undefined;
    }
  }

  resetConversation(): void {
    this.abortActiveStream();
    this.selectRequestVersion++;
    this.activeConversationId.set(null);
    this.messages.set([]);
    this.error.set(null);
    this.isSending.set(false);
    this.currentLiveStatus.set(null);
  }

  async selectConversation(id: string): Promise<void> {
    if (this.activeConversationId() === id) return;
    this.abortActiveStream();
    const requestVersion = ++this.selectRequestVersion;
    this.isLoadingHistory.set(true);
    this.error.set(null);
    try {
      const detail = await firstValueFrom(this.conversationService.getConversation(id));
      if (requestVersion !== this.selectRequestVersion) return;
      this.activeConversationId.set(detail.id);
      this.messages.set(detail.messages || []);
    } catch {
      if (requestVersion === this.selectRequestVersion) {
        this.error.set(ApiMessages.ConversationLoadFailed);
      }
    } finally {
      if (requestVersion === this.selectRequestVersion) {
        this.isLoadingHistory.set(false);
      }
    }
  }

  async loadConversations(): Promise<void> {
    this.isLoadingHistory.set(true);
    try {
      const list = await firstValueFrom(this.conversationService.getConversations(50, 0));
      this.conversations.set(list || []);
    } catch {
      // Non-critical background retrieval
    } finally {
      this.isLoadingHistory.set(false);
    }
  }

  async deleteConversation(id: string): Promise<void> {
    try {
      await firstValueFrom(this.conversationService.deleteConversation(id));
      this.conversations.update(list => list.filter(c => c.id !== id));
      if (this.activeConversationId() === id) {
        this.resetConversation();
      }
    } catch {
      this.error.set(ApiMessages.ConversationDeleteFailed.detail);
    }
  }

  triggerModal(modalName: string): void {
    this.modalActuation.set(modalName);
  }

  clearModalActuation(): void {
    this.modalActuation.set(null);
  }

  navigateActuation(path: string | readonly string[], queryParams?: Params): void {
    if (this.isExpanded()) {
      this.isExpanded.set(false);
    }
    const target = typeof path === 'string' ? path : path.join('/');
    this.workspaceRouteService.resolveAndNavigate(target, queryParams);
  }

  async sendMessage(prompt: string): Promise<void> {
    const text = prompt.trim();
    if (!text || this.isSending()) return;

    this.abortActiveStream();
    const abortController = new AbortController();
    this.activeStreamAbort = abortController;

    this.error.set(null);
    this.isSending.set(true);
    this.currentLiveStatus.set({ stage: 'thinking', message: 'Thinking...' });

    let conversationId = this.activeConversationId();
    if (!conversationId) {
      try {
        const shell = await firstValueFrom(this.conversationService.createConversation());
        if (abortController.signal.aborted) return;
        conversationId = shell.id;
        this.activeConversationId.set(conversationId);
        this.conversations.update(list => [
          { ...shell, title: text.slice(0, 60) },
          ...list.filter(c => c.id !== shell.id),
        ]);
      } catch {
        this.error.set(ApiMessages.ConversationStartFailed);
        this.isSending.set(false);
        this.currentLiveStatus.set(null);
        return;
      }
    }

    const targetConversationId = conversationId;
    const optimisticUser: MessageDto = {
      id: `temp-user-${crypto.randomUUID()}`,
      role: 'User',
      content: text,
      createdAt: new Date().toISOString(),
      rewritten: false,
      citations: [],
    };
    this.messages.update(list => [...list, optimisticUser]);

    const isStillActive = () =>
      !abortController.signal.aborted && this.activeConversationId() === targetConversationId;

    const session = createAssistantStreamSession({
      isActive: isStillActive,
      tokenStatus: { stage: 'answering', message: 'Streaming response...' },
      onStatusChange: (status) => this.currentLiveStatus.set(status),
      onDataChanged: () => this.realtimeStateService.notifyDataChanged(),
      onStateSnapshot: (version) => this.realtimeStateService.handleStateSnapshot(version),
      onError: (errMsg) => this.error.set(errMsg),
      onUpsertAssistant: (assistant, previousId) => {
        const matchId = previousId ?? assistant.id;
        this.messages.update(list => {
          const idx = list.findIndex(m => m.id === matchId || m.id === assistant.id);
          if (idx === -1) return [...list, assistant];
          const next = [...list];
          next[idx] = assistant;
          return next;
        });
      },
    });

    try {
      const questionPayload =
        this.activePersonaId() !== 'general'
          ? `[Persona: ${this.activePersona().roleTitle}] ${text}`
          : text;

      await this.streamService.streamMessage(
        {
          conversationId: targetConversationId,
          question: questionPayload,
          limit: 5,
          signal: abortController.signal,
        },
        session.callbacks
      );
    } catch (err: unknown) {
      if (abortController.signal.aborted) return;
      const message = err instanceof Error && err.message ? err.message : ApiMessages.CopilotStreamFailed;
      if (isStillActive()) {
        this.error.set(message);
        const partial = session.getAssistantMessage();
        if (partial && !partial.content && !partial.actionCard) {
          this.messages.update(list => list.filter(m => m.id !== partial.id));
        }
      }
    } finally {
      if (this.activeStreamAbort === abortController) {
        this.activeStreamAbort = undefined;
        this.isSending.set(false);
        this.currentLiveStatus.set(null);
      }
    }
  }

  async confirmActionCardApproval(approvalId: string): Promise<boolean> {
    try {
      const res = await firstValueFrom(this.conversationService.confirmApproval(approvalId));
      if (res.data?.success && res.data?.changedData) {
        this.realtimeStateService.notifyDataChanged();
      }
      return res.data?.success ?? false;
    } catch {
      return false;
    }
  }

  async dismissActionCardApproval(approvalId: string): Promise<boolean> {
    try {
      const res = await firstValueFrom(this.conversationService.dismissApproval(approvalId));
      return res.success;
    } catch {
      return false;
    }
  }
}
