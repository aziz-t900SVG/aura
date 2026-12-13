import { useEffect, useRef } from 'react';
import MessageBubble from './MessageBubble.jsx';
import { MicIcon, SendIcon, StopIcon, TrashIcon } from './Icons.jsx';

const SUGGESTIONS = [
  'Explain quantum entanglement like I am curious, not a physicist',
  'Draft a short, warm message to reschedule a meeting',
  'Solve 3x² − 12x + 9 = 0 step by step',
  'What can you do with voice and the camera?',
];

const MODE_LABEL = {
  chat: null,
  'explain-math': 'Mathematics',
  'explain-science': 'Science',
  homework: 'Homework tutor',
  summarize: 'Summarize',
  questions: 'Study questions',
  vision: 'Vision',
};

export default function ChatPanel({
  messages,
  status,
  onSend,
  onStop,
  onClear,
  error,
  aiConfigured,
  draft,
  setDraft,
  voice,
  mode,
  keyEnv,
}) {
  const scrollRef = useRef(null);
  const inputRef = useRef(null);
  const thinking = status === 'thinking';

  const lastContent = messages[messages.length - 1]?.content || '';
  useEffect(() => {
    const node = scrollRef.current;
    if (node) node.scrollTop = node.scrollHeight;
  }, [messages.length, lastContent, thinking]);

  useEffect(() => {
    const node = inputRef.current;
    if (!node) return;
    node.style.height = 'auto';
    node.style.height = `${Math.min(node.scrollHeight, 168)}px`;
  }, [draft]);

  const submit = () => {
    const text = draft.trim();
    if (!text || thinking) return;
    onSend(text);
    setDraft('');
  };

  const handleKeyDown = (event) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      submit();
    }
  };

  const streamingId = thinking ? messages[messages.length - 1]?.id : null;

  return (
    <div className="chat">
      <div className="chat__scroll" ref={scrollRef}>
        {messages.length === 0 ? (
          <div className="chat__empty">
            <h2>AURA is listening</h2>
            <p>
              Ask anything: reasoning, writing, code, maths, science. Switch to Voice to talk,
              or Vision to show me something through your camera.
            </p>
            <div className="suggestions">
              {SUGGESTIONS.map((suggestion) => (
                <button key={suggestion} type="button" className="suggestion" onClick={() => onSend(suggestion)}>
                  {suggestion}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((message) => (
            <MessageBubble
              key={message.id}
              message={message}
              streaming={thinking && message.id === streamingId && Boolean(message.content)}
            />
          ))
        )}

        {thinking && !messages[messages.length - 1]?.content ? (
          <div className="msg">
            <div className="msg__avatar" aria-hidden="true">AE</div>
            <div className="msg__body">
              <div className="thinking">
                <span className="dots" aria-hidden="true"><i /><i /><i /></span>
                AURA is thinking
              </div>
            </div>
          </div>
        ) : null}

        {error ? (
          <div className={`note ${error.code === 'not_configured' ? '' : 'note--error'}`} style={{ marginBottom: 14 }}>
            <span>
              {error.code === 'not_configured' ? (
                <>
                  <strong>Setup needed.</strong> The server has no AI credential yet. Add{' '}
                  <code>{keyEnv || 'GEMINI_API_KEY'}</code> to the server environment and reload.
                  Everything else on this page works.
                </>
              ) : (
                <><strong>Request failed.</strong> {error.message}</>
              )}
            </span>
          </div>
        ) : null}
      </div>

      <div className="composer">
        <div className="composer__row">
          <textarea
            ref={inputRef}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={aiConfigured ? 'Message AURA…' : 'Message AURA (needs a server API key)…'}
            rows={1}
            aria-label="Message AURA"
            maxLength={4000}
          />
          <button
            type="button"
            className={`icon-btn mic-btn ${voice.listening ? 'mic-btn--live' : ''}`}
            onClick={() => (voice.listening ? voice.stopListening() : voice.startListening())}
            aria-pressed={voice.listening}
            title={voice.listening ? 'Stop listening' : 'Speak instead of typing'}
          >
            <MicIcon />
          </button>
          {thinking ? (
            <button type="button" className="send-btn" onClick={onStop} title="Stop generating">
              <StopIcon />
            </button>
          ) : (
            <button type="button" className="send-btn" onClick={submit} disabled={!draft.trim()} title="Send">
              <SendIcon />
            </button>
          )}
        </div>
        <div className="composer__hint">
          <span>Enter to send</span>
          <span className="dot-sep">·</span>
          <span>Shift+Enter for a new line</span>
          {MODE_LABEL[mode] ? (<><span className="dot-sep">·</span><span>mode: {MODE_LABEL[mode]}</span></>) : null}
          <span className="dot-sep">·</span>
          <span>{draft.length}/4000</span>
          <span style={{ marginLeft: 'auto' }}>
            <button type="button" className="mini-btn mini-btn--danger" onClick={onClear}>
              <TrashIcon width={12} height={12} style={{ verticalAlign: '-2px', marginRight: 4 }} />
              Clear chat
            </button>
          </span>
        </div>
      </div>
    </div>
  );
}
