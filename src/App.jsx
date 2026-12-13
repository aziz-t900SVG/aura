import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import AICore from './components/AICore.jsx';
import ChatPanel from './components/ChatPanel.jsx';
import VoicePanel from './components/VoicePanel.jsx';
import VisionPanel from './components/VisionPanel.jsx';
import StudyPanel, { STUDY_MODES } from './components/StudyPanel.jsx';
import Dashboard from './components/Dashboard.jsx';
import AccessGate from './components/AccessGate.jsx';
import { useAura } from './hooks/useAura.js';
import { useVoice } from './hooks/useVoice.js';
import { AlertIcon, BookIcon, CameraIcon, ChatIcon, CoreMark, GridIcon, MicIcon, SettingsIcon } from './components/Icons.jsx';

const NAV = [
  { id: 'chat', label: 'Chat', title: 'Conversation', sub: 'Real-time dialogue with the Aura core', Icon: ChatIcon },
  { id: 'voice', label: 'Voice', title: 'Voice channel', sub: 'Speak to Aura and hear the answer', Icon: MicIcon },
  { id: 'vision', label: 'Vision', title: 'Computer vision', sub: 'Show Aura what you are looking at', Icon: CameraIcon },
  { id: 'study', label: 'Study', title: 'Study assistant', sub: 'Maths, science, homework and revision', Icon: BookIcon },
];

const STATUS_TEXT = {
  idle: 'online',
  thinking: 'thinking',
  listening: 'listening',
  speaking: 'speaking',
};

export default function App() {
  const aura = useAura();
  const [view, setView] = useState('chat');
  const [studyMode, setStudyMode] = useState('explain-math');
  const [chatMode, setChatMode] = useState('chat');
  const [draft, setDraft] = useState('');
  const [dashOpen, setDashOpen] = useState(false);

  const viewRef = useRef(view);
  viewRef.current = view;
  const spokenRef = useRef(null);
  const sendRef = useRef(aura.send);
  sendRef.current = aura.send;
  const voiceRef = useRef(null);

  const handleVoiceResult = useCallback((text) => {
    if (!text) return;
    if (viewRef.current === 'voice') {
      sendRef.current(text, { mode: 'chat' });
      voiceRef.current?.resetTranscript();
    } else {
      setDraft((current) => (current ? `${current} ${text}` : text));
    }
  }, []);

  const voice = useVoice({ onResult: handleVoiceResult });
  voiceRef.current = voice;

  const activity = aura.status === 'thinking'
    ? 'thinking'
    : voice.speaking
      ? 'speaking'
      : voice.listening
        ? 'listening'
        : 'idle';

  const level = voice.listening || voice.speaking ? Math.max(voice.level, voice.speaking ? 0.35 : 0) : 0;

  const lastAssistant = useMemo(() => {
    const messages = aura.active?.messages || [];
    for (let i = messages.length - 1; i >= 0; i -= 1) {
      const message = messages[i];
      if (message.role === 'assistant' && !message.pending && message.content) return message;
    }
    return null;
  }, [aura.active]);

  useEffect(() => {
    if (!lastAssistant || !aura.settings.tts) return;
    if (spokenRef.current === lastAssistant.id) return;
    spokenRef.current = lastAssistant.id;
    const fresh = Date.now() - (lastAssistant.at || 0) < 30000;
    if (fresh) {
      voice.speak(lastAssistant.content, {
        rate: aura.settings.rate,
        voiceName: aura.settings.voiceName,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lastAssistant?.id]);

  const current = NAV.find((item) => item.id === view) || NAV[0];
  const modeLabel = STUDY_MODES.find((item) => item.id === chatMode)?.title;

  const handleStudy = (text, mode) => {
    setStudyMode(mode);
    setChatMode(mode);
    aura.send(text, { mode });
    setView('chat');
  };

  const handleVision = (question, frame) => {
    aura.send(question, { mode: 'vision', image: frame });
    setView('chat');
  };

  const resetAll = () => {
    aura.clearActive();
    setDraft('');
    voice.resetTranscript();
  };

  if (!aura.health.loading && aura.health.accessRequired && !aura.health.authorized) {
    return (
      <div className="shell">
        <div className="backdrop" aria-hidden="true">
          <div className="backdrop__grad" />
          <div className="backdrop__grid" />
          <div className="backdrop__beam" />
          <div className="backdrop__scan" />
        </div>
        <AccessGate onUnlocked={() => aura.refreshHealth()} />
      </div>
    );
  }

  return (
    <div
      className={`shell ${aura.settings.reducedMotion ? 'reduced-motion' : ''}`}
      style={{ '--glow-strength': aura.settings.glow }}
    >
      <div className="backdrop" aria-hidden="true">
        <div className="backdrop__grad" />
        <div className="backdrop__grid" />
        <div className="backdrop__beam" />
        <div className="backdrop__scan" />
      </div>

      <header className="topbar">
        <div className="brand">
          <CoreMark className="brand__mark" />
          <div className="brand__text">
            <div className="brand__name">AURA</div>
            <div className="brand__tag">holographic assistant</div>
          </div>
        </div>

        <div className="topbar__spacer" />

        <span className={`status-pill ${aura.health.aiConfigured ? '' : 'status-pill--warn'}`}>
          <span className="status-pill__dot" />
          {aura.health.loading ? 'linking' : aura.health.aiConfigured ? STATUS_TEXT[activity] || 'online' : 'setup needed'}
        </span>

        <button
          type="button"
          className="icon-btn"
          onClick={() => setDashOpen((open) => !open)}
          aria-pressed={dashOpen}
          title="Dashboard"
        >
          <GridIcon />
        </button>
      </header>

      <div className="main">
        <aside className="rail" aria-label="Sections">
          <div className="rail__label">Sections</div>
          {NAV.map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              className="nav-item"
              aria-current={view === id}
              onClick={() => setView(id)}
            >
              <Icon />
              <span>{label}</span>
            </button>
          ))}
          <div className="rail__foot">
            <strong>Core status</strong>
            {aura.health.aiConfigured
              ? `${aura.health.providerLabel || 'AI'} · ${aura.health.model || 'model'} — keys stay on the server.`
              : 'No API credential yet. Add one on the server to go live.'}
          </div>
        </aside>

        <section className="stage">
          <div className="stage__head">
            <div>
              <h1 className="stage__title">{current.title}</h1>
              <p className="stage__sub">{current.sub}</p>
            </div>
            <div className="row" style={{ gap: 8 }}>
              {view === 'chat' && chatMode !== 'chat' && modeLabel ? (
                <span className="mode-chip">
                  <SettingsIcon width={12} height={12} />
                  {modeLabel}
                  <button
                    type="button"
                    onClick={() => setChatMode('chat')}
                    style={{ color: 'inherit', opacity: 0.7, marginLeft: 2 }}
                    title="Back to general chat"
                  >
                    ×
                  </button>
                </span>
              ) : null}
              <span className="mode-chip">{aura.active?.messages.filter((m) => m.role === 'user').length || 0} turns</span>
            </div>
          </div>

          {!aura.health.loading && !aura.health.aiConfigured ? (
            <div className="setup">
              <span className="setup__icon"><AlertIcon /></span>
              <span>
                <strong>Aura is running without an AI credential.</strong> The interface, voice, camera and study
                panels all work, but answers need a key. On the server, set{' '}
                <code>{aura.health.keyEnv || 'AI_API_KEY'}</code> in the environment (or in the host's secret
                settings) and restart. The key is only read by the backend.
              </span>
            </div>
          ) : null}

          <div className="core-wrap" style={{ height: 132 }}>
            <div className="core-halo" />
            <AICore state={activity} level={level} />
          </div>

          <div className="panel">
            {view === 'chat' ? (
              <ChatPanel
                messages={aura.active?.messages || []}
                status={aura.status}
                onSend={(text) => aura.send(text, { mode: chatMode })}
                onStop={aura.stop}
                onClear={resetAll}
                error={aura.error}
                aiConfigured={aura.health.aiConfigured}
                draft={draft}
                setDraft={setDraft}
                voice={voice}
                mode={chatMode}
                keyEnv={aura.health.keyEnv}
              />
            ) : null}

            {view === 'voice' ? (
              <VoicePanel
                voice={voice}
                status={aura.status}
                aiConfigured={aura.health.aiConfigured}
                settings={aura.settings}
                setSettings={aura.setSettings}
                onSendText={(text) => {
                  if (!text.trim()) return;
                  aura.send(text, { mode: 'chat' });
                  voice.resetTranscript();
                }}
              />
            ) : null}

            {view === 'vision' ? (
              <VisionPanel
                onAsk={handleVision}
                status={aura.status}
                aiConfigured={aura.health.aiConfigured}
              />
            ) : null}

            {view === 'study' ? (
              <StudyPanel
                mode={studyMode}
                setMode={setStudyMode}
                onSubmit={handleStudy}
                status={aura.status}
                aiConfigured={aura.health.aiConfigured}
              />
            ) : null}
          </div>
        </section>

        <aside className={`dash ${dashOpen ? 'dash--open' : ''}`} aria-label="Dashboard">
          <Dashboard
            status={activity}
            level={level}
            conversations={aura.conversations}
            activeId={aura.activeId}
            onSelect={aura.selectConversation}
            onNew={aura.newConversation}
            onDelete={aura.deleteConversation}
            settings={aura.settings}
            setSettings={aura.setSettings}
            health={aura.health}
            onReset={resetAll}
          />
        </aside>
      </div>

      <nav className="mobile-nav" aria-label="Sections">
        {NAV.map(({ id, label, Icon }) => (
          <button key={id} type="button" aria-current={view === id} onClick={() => { setView(id); setDashOpen(false); }}>
            <Icon width={19} height={19} />
            {label}
          </button>
        ))}
        <button type="button" aria-current={dashOpen} onClick={() => setDashOpen((open) => !open)}>
          <GridIcon width={19} height={19} />
          Dashboard
        </button>
      </nav>
    </div>
  );
}
