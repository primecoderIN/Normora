import { describe, expect, it, vi } from 'vitest';
import { MessageDto } from '@core/services/conversation.service';
import { createAssistantStreamSession } from './conversation-stream.reducer';

describe('createAssistantStreamSession', () => {
  it('merges tool calls, canonical citation ID, and streamed tokens into one bubble', () => {
    const messages: MessageDto[] = [];
    const onStatusChange = vi.fn();
    const onDataChanged = vi.fn();
    const onStateSnapshot = vi.fn();
    const onError = vi.fn();

    const session = createAssistantStreamSession({
      isActive: () => true,
      onStatusChange,
      onDataChanged,
      onStateSnapshot,
      onError,
      onUpsertAssistant: (assistant, previousId) => {
        const matchId = previousId ?? assistant.id;
        const idx = messages.findIndex(m => m.id === matchId || m.id === assistant.id);
        if (idx === -1) messages.push(assistant);
        else messages[idx] = assistant;
      },
    });

    session.callbacks.onToolStarted?.({
      toolCallId: 'call-1',
      toolName: 'search_company_documents',
      label: 'Searching policies',
    });
    session.callbacks.onToolCompleted?.({
      toolCallId: 'call-1',
      toolName: 'search_company_documents',
      summary: 'Found 3 excerpts',
      success: true,
      changedData: true,
    });
    session.callbacks.onCitations?.({
      assistantMessageId: 'server-msg-42',
      sources: [
        {
          documentId: 'doc-1',
          documentChunkId: 'chunk-9',
          fileName: 'Handbook.pdf',
          score: 0.92,
          isOutdated: false,
        },
      ],
    });
    session.callbacks.onToken?.('Hello ');
    session.callbacks.onToken?.('world!');
    session.callbacks.onStateSnapshot?.(7);
    session.callbacks.onDone?.();

    expect(messages).toHaveLength(1);
    expect(messages[0].id).toBe('server-msg-42');
    expect(messages[0].content).toBe('Hello world!');
    expect(messages[0].citations).toHaveLength(1);
    expect(messages[0].tools?.[0].status).toBe('completed');
    expect(onDataChanged).toHaveBeenCalledOnce();
    expect(onStateSnapshot).toHaveBeenCalledWith(7);
    expect(onError).not.toHaveBeenCalled();
  });

  it('ignores stream frames after session becomes inactive (aborted or thread switched)', () => {
    let active = true;
    const onUpsert = vi.fn();
    const session = createAssistantStreamSession({
      isActive: () => active,
      onStatusChange: vi.fn(),
      onDataChanged: vi.fn(),
      onStateSnapshot: vi.fn(),
      onError: vi.fn(),
      onUpsertAssistant: onUpsert,
    });

    active = false;
    session.callbacks.onToken?.('stale chunk');
    session.callbacks.onCitations?.({ assistantMessageId: 'stale', sources: [] });

    expect(onUpsert).not.toHaveBeenCalled();
  });
});
