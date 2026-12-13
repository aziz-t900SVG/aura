import { useEffect } from 'react';
import Waveform from './Waveform.jsx';
import { MicIcon, SpeakerIcon, SpeakerOffIcon, StopIcon } from './Icons.jsx';

export default function VoicePanel({ voice, onSendText, status, aiConfigured, settings, setSettings }) {
  const { supported, listening, interim, level, speaking, error, micReady, analyserRef, voices } = voice;

  useEffect(() => {
    if (!settings.tts) voice.stopSpeaking();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings.tts]);

  const hint = listening
    ? 'Listening… speak now'
    : speaking
      ? 'AURA is speaking'
      : micReady
        ? 'Microphone ready'
        : 'Microphone is off';

  return (
    <div className="voice">
      <div className="row">
        <button
          type="button"
          className={`btn ${listening ? '' : 'btn--primary'}`}
          onClick={() => (listening ? voice.stopListening() : voice.startListening())}
          disabled={!supported}
        >
          {listening ? <StopIcon /> : <MicIcon />}
          {listening ? 'Stop listening' : 'Start listening'}
        </button>
        <button
          type="button"
          className="btn"
          onClick={() => voice.speak('AURA voice channel is ready.', { rate: settings.rate, voiceName: settings.voiceName })}
          disabled={speaking}
        >
          <SpeakerIcon />
          Test voice
        </button>
        <button type="button" className="icon-btn" onClick={() => setSettings((s) => ({ ...s, tts: !s.tts }))} aria-pressed={settings.tts} title="Speak replies aloud">
          {settings.tts ? <SpeakerIcon /> : <SpeakerOffIcon />}
        </button>
        <span className="mode-chip">{hint}</span>
      </div>

      {!supported ? (
        <div className="note">
          <span>
            <strong>Speech recognition is not available in this browser.</strong> Chrome, Edge and Safari support it.
            You can still type in the Chat panel and have replies read aloud here.
          </span>
        </div>
      ) : null}

      {error ? <div className="note note--error"><span>{error}</span></div> : null}

      <div className="wave">
        <Waveform analyserRef={analyserRef} active={listening || micReady} />
        {!listening && !micReady ? <div className="wave__hint">microphone idle</div> : null}
      </div>

      <div className="row" style={{ gap: 14 }}>
        <span className="mode-chip">level {(level * 100).toFixed(0)}%</span>
        <div style={{ flex: 1, height: 6, borderRadius: 6, background: 'rgba(70,150,220,0.15)', overflow: 'hidden' }}>
          <div style={{ width: `${Math.min(100, level * 140)}%`, height: '100%', background: 'linear-gradient(90deg,#22e0ff,#3b82f6)', transition: 'width .12s linear' }} />
        </div>
      </div>

      <div className={`transcript ${voice.transcript || interim ? '' : 'transcript--empty'}`}>
        {voice.transcript || 'Your speech appears here, then AURA answers out loud when “Speak replies” is on.'}
        {interim ? <span style={{ opacity: 0.55 }}> {interim}</span> : null}
      </div>

      <div className="row">
        <button
          type="button"
          className="btn btn--primary"
          onClick={() => onSendText(voice.transcript)}
          disabled={!voice.transcript.trim() || status === 'thinking'}
        >
          Send transcript to AURA
        </button>
        <button type="button" className="btn" onClick={voice.resetTranscript} disabled={!voice.transcript}>
          Clear transcript
        </button>
      </div>

      <div className="card" style={{ background: 'rgba(6,16,32,0.55)' }}>
        <div className="card__head"><span>Voice output</span></div>
        <div className="setting">
          <span>Speak replies aloud</span>
          <button type="button" className="toggle" aria-pressed={settings.tts} onClick={() => setSettings((s) => ({ ...s, tts: !s.tts }))} />
        </div>
        <div className="setting">
          <span>Voice</span>
          <select value={settings.voiceName} onChange={(event) => setSettings((s) => ({ ...s, voiceName: event.target.value }))}>
            <option value="">Browser default</option>
            {voices.map((voiceOption) => (
              <option key={voiceOption.name} value={voiceOption.name}>{voiceOption.name} ({voiceOption.lang})</option>
            ))}
          </select>
        </div>
        <div className="setting">
          <span>Speed {settings.rate.toFixed(2)}×</span>
          <input
            type="range"
            min="0.6"
            max="1.6"
            step="0.05"
            value={settings.rate}
            onChange={(event) => setSettings((s) => ({ ...s, rate: Number(event.target.value) }))}
          />
        </div>
      </div>

      <p style={{ margin: 0, fontSize: 11.5, color: 'var(--text-faint)' }}>
        The microphone only opens when you press a button, and it closes as soon as you stop.
        {aiConfigured ? '' : ' Replies need the server API key.'}
      </p>
    </div>
  );
}
