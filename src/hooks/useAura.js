import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ApiError, getHealth, streamChat } from '../lib/api.js';
import { loadState, saveState } from '../lib/storage.js';
import { titleFrom } from '../lib/format.js';

const uid = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

export const DEFAULT_SETTINGS = { tts: true, rate: 1, voiceName: '', glow: 1, reducedMotion: false };

const createConversation = () => ({
  id: uid(),
  title: 'New conversation',
  messages: [],
  createdAt: Date.now(),
  updatedAt: Date.now(),
});

/** Single source of truth for conversations, streaming and app settings. */
export function useAura() {
  const boot = useRef(loadState()).current;

  const [conversations, setConversations] = useState(() => {
    const stored = boot?.conversations?.filter((c) => c && Array.isArray(c.messages)) || [];
    return stored.length ? stored : [createConversation()];
  });
  const [activeId, setActiveId] = useState(() => {
    const stored = boot?.conversations || [];
    return stored.some((c) => c.id === boot?.activeId) ? boot.activeId : stored[0]?.id || null;
  });
  const [settings, setSettings] = useState(() => ({ ...DEFAULT_SETTINGS, ...(boot?.settings || {}) }));
  const [status, setStatus] = useState('idle');
  const [error, setError] = useState(null);
  const [health, setHealth] = useState({ loading: true, aiConfigured: false, model: null });

  const abortRef = useRef(null);
  const activeIdRef = useRef(activeId);
  activeIdRef.current = activeId;

  const active = useMemo(
    () => conversations.find((c) => c.id === activeId) || conversations[0],
    [conversations, activeId],
  );

  useEffect(() => {
    if (!activeId && conversations[0]) setActiveId(conversations[0].id);
  }, [activeId, conversations]);

  useEffect(() => {
    const timer = setTimeout(() => saveState({ conversations, activeId, settings }), 350);
    return () => clearTimeout(timer);
  }, [conversations, activeId, settings]);

  const refreshHealth = useCallback(async () => {
    try {
      const data = await getHealth();
      setHealth({
        loading: false,
        aiConfigured: Boolean(data.aiConfigured),
        model: data.model,
        providerLabel: data.providerLabel,
        keyEnv: data.keyEnv,
        accessRequired: Boolean(data.accessRequired),
        authorized: data.authorized !== false,
      });
    } catch {
      setHealth((current) => ({ ...current, loading: false, aiConfigured: false }));
    }
  }, []);

  useEffect(() => { refreshHealth(); }, [refreshHealth]);

  useEffect(() => () => abortRef.current?.abort(), []);

  const patchConversation = useCallback((id, updater) => {
    setConversations((current) => current.map((conversation) => (
      conversation.id === id ? updater(conversation) : conversation
    )));
  }, []);

  const newConversation = useCallback(() => {
    abortRef.current?.abort();
    const conversation = createConversation();
    setConversations((current) => [conversation, ...current]);
    setActiveId(conversation.id);
    setError(null);
    setStatus('idle');
    return conversation.id;
  }, []);

  const selectConversation = useCallback((id) => {
    abortRef.current?.abort();
    setActiveId(id);
    setStatus('idle');
    setError(null);
  }, []);

  const deleteConversation = useCallback((id) => {
    setConversations((current) => {
      const next = current.filter((conversation) => conversation.id !== id);
      const list = next.length ? next : [createConversation()];
      if (id === activeIdRef.current) setActiveId(list[0].id);
      return list;
    });
  }, []);

  const clearActive = useCallback(() => {
    abortRef.current?.abort();
    const id = activeIdRef.current;
    patchConversation(id, (conversation) => ({
      ...conversation,
      title: 'New conversation',
      messages: [],
      updatedAt: Date.now(),
    }));
    setError(null);
    setStatus('idle');
  }, [patchConversation]);

  const stop = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    setStatus('idle');
  }, []);

  /**
   * Sends a user turn and streams the reply into a placeholder assistant turn.
   * `image` is an in-memory data URL used once for a vision request.
   */
  const send = useCallback(async (text, { mode = 'chat', image = null } = {}) => {
    const content = (text || '').trim();
    if (!content || status === 'thinking') return false;

    const conversationId = activeIdRef.current;
    const userMessage = { id: uid(), role: 'user', content, image: image || undefined, mode, at: Date.now() };
    const assistantId = uid();

    let history = [];
    setConversations((current) => current.map((conversation) => {
      if (conversation.id !== conversationId) return conversation;
      history = conversation.messages
        .filter((message) => message.content && !message.pending)
        .slice(-18)
        .map(({ role, content: text_ }) => ({ role, content: text_ }));
      return {
        ...conversation,
        title: conversation.messages.length ? conversation.title : titleFrom(content),
        messages: [
          ...conversation.messages,
          userMessage,
          { id: assistantId, role: 'assistant', content: '', pending: true, mode, at: Date.now() },
        ],
        updatedAt: Date.now(),
      };
    }));

    setError(null);
    setStatus('thinking');

    const controller = new AbortController();
    abortRef.current = controller;

    const patchAssistant = (updater) => patchConversation(conversationId, (conversation) => ({
      ...conversation,
      messages: conversation.messages.map((message) => (message.id === assistantId ? updater(message) : message)),
    }));

    try {
      await streamChat({
        messages: [...history, { role: 'user', content }],
        mode,
        image,
        signal: controller.signal,
        onDelta: (_chunk, full) => {
          patchAssistant((message) => ({ ...message, content: full, pending: true }));
        },
        onDone: ({ text: finalText }) => {
          patchAssistant((message) => ({
            ...message,
            content: finalText || message.content,
            pending: false,
          }));
        },
      });
      return true;
    } catch (caught) {
      if (caught?.name === 'AbortError') {
        patchAssistant((message) => ({
          ...message,
          pending: false,
          content: message.content || '_(stopped)_',
        }));
        return false;
      }
      const apiError = caught instanceof ApiError ? caught : new ApiError('network', 'Could not reach the AURA server.');
      setError({ code: apiError.code, message: apiError.message });
      patchAssistant((message) => ({
        ...message,
        pending: false,
        content: message.content || '',
        failed: true,
      }));
      return false;
    } finally {
      if (abortRef.current === controller) abortRef.current = null;
      setStatus('idle');
    }
  }, [patchConversation, status]);

  return {
    conversations,
    active,
    activeId: active?.id || null,
    settings,
    setSettings,
    status,
    error,
    setError,
    health,
    refreshHealth,
    send,
    stop,
    clearActive,
    newConversation,
    selectConversation,
    deleteConversation,
  };
}
