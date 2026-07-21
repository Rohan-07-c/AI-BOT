import { useState, useCallback } from 'react';
import { v4 as uuidv4 } from 'uuid';
import type { Message, Conversation } from '../types';
import { streamGroqChat } from '../groq';

function makeId() {
  return uuidv4();
}

function firstUserTitle(msg: string): string {
  const truncated = msg.trim().slice(0, 48);
  return truncated.length < msg.trim().length ? truncated + '…' : truncated;
}

export function useChat() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [isStreaming, setIsStreaming] = useState(false);
  const [abortController, setAbortController] = useState<AbortController | null>(null);

  const activeConversation = conversations.find((c) => c.id === activeId) ?? null;
  const messages = activeConversation?.messages ?? [];

  const newConversation = useCallback(() => {
    const id = makeId();
    const conv: Conversation = { id, title: 'New chat', messages: [], createdAt: Date.now() };
    setConversations((prev) => [conv, ...prev]);
    setActiveId(id);
    return id;
  }, []);

  const sendMessage = useCallback(
    async (userText: string) => {
      if (!userText.trim() || isStreaming) return;

      let convId = activeId;
      if (!convId) {
        convId = makeId();
        const conv: Conversation = {
          id: convId,
          title: firstUserTitle(userText),
          messages: [],
          createdAt: Date.now(),
        };
        setConversations((prev) => [conv, ...prev]);
        setActiveId(convId);
      }

      const userMsg: Message = { id: makeId(), role: 'user', content: userText };
      const assistantMsg: Message = {
        id: makeId(),
        role: 'assistant',
        content: '',
        streaming: true,
      };

      // Append user + placeholder assistant message
      setConversations((prev) =>
        prev.map((c) =>
          c.id === convId
            ? {
                ...c,
                title: c.messages.length === 0 ? firstUserTitle(userText) : c.title,
                messages: [...c.messages, userMsg, assistantMsg],
              }
            : c,
        ),
      );

      const ctrl = new AbortController();
      setAbortController(ctrl);
      setIsStreaming(true);

      try {
        // Build messages array up to (not including) the empty assistant placeholder
        const historyForApi: Message[] = [
          ...(activeConversation?.messages ?? []),
          userMsg,
        ];

        await streamGroqChat(
          historyForApi,
          (token) => {
            setConversations((prev) =>
              prev.map((c) =>
                c.id === convId
                  ? {
                      ...c,
                      messages: c.messages.map((m) =>
                        m.id === assistantMsg.id
                          ? { ...m, content: m.content + token }
                          : m,
                      ),
                    }
                  : c,
              ),
            );
          },
          ctrl.signal,
          (metrics) => {
            setConversations((prev) =>
              prev.map((c) =>
                c.id === convId
                  ? {
                      ...c,
                      messages: c.messages.map((m) =>
                        m.id === assistantMsg.id ? { ...m, metrics } : m,
                      ),
                    }
                  : c,
              ),
            );
          },
        );
      } catch (err: unknown) {
        const isAbort =
          err instanceof DOMException && err.name === 'AbortError';
        const errorText = isAbort
          ? '_(Response stopped)_'
          : `**Error:** ${err instanceof Error ? err.message : String(err)}`;

        setConversations((prev) =>
          prev.map((c) =>
            c.id === convId
              ? {
                  ...c,
                  messages: c.messages.map((m) =>
                    m.id === assistantMsg.id
                      ? { ...m, content: errorText, error: !isAbort }
                      : m,
                  ),
                }
              : c,
          ),
        );
      } finally {
        // Mark streaming done
        setConversations((prev) =>
          prev.map((c) =>
            c.id === convId
              ? {
                  ...c,
                  messages: c.messages.map((m) =>
                    m.id === assistantMsg.id ? { ...m, streaming: false } : m,
                  ),
                }
              : c,
          ),
        );
        setIsStreaming(false);
        setAbortController(null);
      }
    },
    [activeId, activeConversation, isStreaming],
  );

  const stopStreaming = useCallback(() => {
    abortController?.abort();
  }, [abortController]);

  const clearMessages = useCallback(() => {
    if (!activeId) return;
    setConversations((prev) =>
      prev.map((c) => (c.id === activeId ? { ...c, messages: [] } : c)),
    );
  }, [activeId]);

  const deleteConversation = useCallback((id: string) => {
    setConversations((prev) => {
      const next = prev.filter((c) => c.id !== id);
      // If the deleted conversation was active, pick the first remaining one
      if (id === activeId) {
        setActiveId(next.length > 0 ? next[0].id : null);
      }
      return next;
    });
  }, [activeId]);

  const clearAllConversations = useCallback(() => {
    setConversations([]);
    setActiveId(null);
  }, []);

  return {
    conversations,
    activeConversation,
    messages,
    isStreaming,
    newConversation,
    setActiveId,
    sendMessage,
    stopStreaming,
    clearMessages,
    deleteConversation,
    clearAllConversations,
  };
}
