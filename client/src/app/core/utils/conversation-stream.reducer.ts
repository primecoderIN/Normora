import { ActionCardDto, MessageDto } from '@core/services/conversation.service';
import {
  StreamCallbacks,
  StreamCitationsPayload,
  StreamStatusPayload,
  StreamToolCompletedPayload,
  StreamToolStartedPayload,
} from '@core/services/conversation-stream.service';

export interface LiveStreamStatus {
  stage: 'thinking' | 'searching' | 'grounding' | 'answering' | 'tool_calling' | 'tool_evaluating';
  message: string;
  toolName?: string;
  detail?: string;
}

export interface AssistantStreamSessionOptions {
  /** Guard evaluated before every state emission to drop events after abort or thread switch. */
  isActive: () => boolean;
  /** Upserts the streaming assistant bubble (replacing `previousId` when server assigns a canonical ID). */
  onUpsertAssistant: (message: MessageDto, previousId?: string) => void;
  /** Updates the live thinking/tool/streaming status indicator. */
  onStatusChange: (status: LiveStreamStatus | null) => void;
  /** Called when a tool mutates workspace data and subscribers should refresh. */
  onDataChanged: () => void;
  /** Called when the server emits a `state_snapshot` event with a canonical `dataVersion`. */
  onStateSnapshot: (dataVersion: number) => void;
  /** Called when the stream emits an explicit error frame. */
  onError: (message: string) => void;
  /** Status payload emitted on each streamed text token (null clears the pill, or pass a streaming indicator). */
  tokenStatus?: LiveStreamStatus | null;
}

export interface AssistantStreamSession {
  readonly callbacks: StreamCallbacks;
  getAssistantMessage(): MessageDto | null;
}

/**
 * Shared SSE stream state reducer used by both CopilotService and full-page Conversations.
 * Eliminates duplicate stream-handling code and prevents duplicate bubbles when citations
 * arrive after tool-call events.
 */
export function createAssistantStreamSession(
  options: AssistantStreamSessionOptions
): AssistantStreamSession {
  let assistantMsg: MessageDto | null = null;
  let trackedBubbleId: string | null = null;

  const ensureAssistantMsg = (): MessageDto => {
    if (!assistantMsg) {
      const tempId = `temp-assistant-${crypto.randomUUID()}`;
      trackedBubbleId = tempId;
      assistantMsg = {
        id: tempId,
        role: 'Assistant',
        content: '',
        createdAt: new Date().toISOString(),
        rewritten: false,
        citations: [],
        tools: [],
      };
      options.onUpsertAssistant({ ...assistantMsg });
    }
    return assistantMsg;
  };

  const syncAssistantMsg = (): void => {
    if (!assistantMsg) return;
    const previousId = trackedBubbleId ?? assistantMsg.id;
    trackedBubbleId = assistantMsg.id;
    options.onUpsertAssistant({ ...assistantMsg }, previousId);
  };

  const callbacks: StreamCallbacks = {
    onStatus: (status: StreamStatusPayload) => {
      if (!options.isActive()) return;
      options.onStatusChange({
        stage: status.stage as LiveStreamStatus['stage'],
        message: status.message,
        toolName: status.toolName,
        detail: status.detail,
      });
    },

    onCitations: (data: StreamCitationsPayload) => {
      if (!options.isActive()) return;
      const current = ensureAssistantMsg();
      assistantMsg = {
        ...current,
        id: data.assistantMessageId || current.id,
        citations: data.sources,
      };
      syncAssistantMsg();
    },

    onToolStarted: (tool: StreamToolStartedPayload) => {
      if (!options.isActive()) return;
      if (tool.label) {
        options.onStatusChange({
          stage: 'tool_calling',
          message: tool.label,
          toolName: tool.toolName,
        });
      }
      const current = ensureAssistantMsg();
      const tools = [...(current.tools || [])];
      const existingIdx = tools.findIndex(t => t.toolCallId === tool.toolCallId);
      if (existingIdx !== -1) {
        tools[existingIdx] = {
          ...tools[existingIdx],
          status: 'running',
          label: tool.label ?? tools[existingIdx].label,
        };
      } else {
        tools.push({
          toolName: tool.toolName || 'tool',
          toolCallId: tool.toolCallId || crypto.randomUUID(),
          status: 'running',
          label: tool.label,
        });
      }
      current.tools = tools;
      syncAssistantMsg();
    },

    onToolCompleted: (tool: StreamToolCompletedPayload) => {
      if (!options.isActive()) return;
      if (tool.summary) {
        options.onStatusChange({
          stage: 'tool_evaluating',
          message: `Synthesizing results from ${tool.summary}...`,
          toolName: tool.toolName,
        });
      }
      if (tool.changedData) {
        options.onDataChanged();
      }
      if (!assistantMsg) return;
      const tools = [...(assistantMsg.tools || [])];
      const existingIdx = tools.findIndex(t => t.toolCallId === tool.toolCallId);
      if (existingIdx !== -1) {
        tools[existingIdx] = {
          ...tools[existingIdx],
          status: tool.success ? 'completed' : 'failed',
          summary: tool.summary,
        };
      } else {
        tools.push({
          toolName: tool.toolName || 'tool',
          toolCallId: tool.toolCallId,
          status: tool.success ? 'completed' : 'failed',
          summary: tool.summary,
        });
      }
      assistantMsg.tools = tools;
      syncAssistantMsg();
    },

    onActionCard: (card: ActionCardDto) => {
      if (!options.isActive()) return;
      const current = ensureAssistantMsg();
      current.actionCard = {
        actionType: card.actionType,
        cardType: card.cardType || card.actionType,
        title: card.title,
        description: card.description,
        parameters: card.parameters || {},
        confirmButtonText: card.confirmButtonText,
        cancelButtonText: card.cancelButtonText,
        approvalId: card.approvalId,
      };
      syncAssistantMsg();
    },

    onToken: (chunk: string) => {
      if (!options.isActive()) return;
      const current = ensureAssistantMsg();
      options.onStatusChange(options.tokenStatus ?? null);
      current.content += chunk;
      syncAssistantMsg();
    },

    onStateSnapshot: (dataVersion: number) => {
      options.onStateSnapshot(dataVersion);
    },

    onDone: () => {
      if (!options.isActive()) return;
      options.onStatusChange(null);
    },

    onError: (errMsg: string) => {
      if (!options.isActive()) return;
      options.onError(errMsg);
    },
  };

  return {
    callbacks,
    getAssistantMessage: () => assistantMsg,
  };
}
