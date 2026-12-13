const KEY = 'aura.state.v1';

/** Persisted shape: conversations (without camera frames), active id and settings. */
export function loadState() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.conversations)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveState(state) {
  try {
    const conversations = state.conversations.slice(0, 30).map((conversation) => ({
      ...conversation,
      messages: conversation.messages.map(({ image, ...rest }) => rest),
    }));
    localStorage.setItem(KEY, JSON.stringify({
      conversations,
      activeId: state.activeId,
      settings: state.settings,
    }));
  } catch {
    /* quota or private mode: history simply is not persisted */
  }
}

export function clearState() {
  try { localStorage.removeItem(KEY); } catch { /* ignore */ }
}
