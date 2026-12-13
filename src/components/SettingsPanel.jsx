import { clearState } from '../lib/storage.js';

export default function SettingsPanel({ settings, setSettings, health, onReset }) {
  return (
    <div className="card">
      <div className="card__head"><span>Settings</span></div>

      <div className="setting">
        <span>Speak replies aloud</span>
        <button
          type="button"
          className="toggle"
          aria-pressed={settings.tts}
          onClick={() => setSettings((current) => ({ ...current, tts: !current.tts }))}
        />
      </div>

      <div className="setting">
        <span>Glow intensity</span>
        <input
          type="range"
          min="0.2"
          max="1.6"
          step="0.1"
          value={settings.glow}
          onChange={(event) => setSettings((current) => ({ ...current, glow: Number(event.target.value) }))}
        />
      </div>

      <div className="setting">
        <span>Reduce motion</span>
        <button
          type="button"
          className="toggle"
          aria-pressed={settings.reducedMotion}
          onClick={() => setSettings((current) => ({ ...current, reducedMotion: !current.reducedMotion }))}
        />
      </div>

      <div className="setting">
        <span>Provider</span>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text-faint)' }}>
          {health.loading ? 'checking…' : health.providerLabel || 'not configured'}
        </span>
      </div>

      <div className="setting">
        <span>Model</span>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text-faint)' }}>
          {health.loading ? 'checking…' : health.model || 'not configured'}
        </span>
      </div>

      <div className="setting">
        <span>API credential</span>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: health.aiConfigured ? 'var(--ok)' : 'var(--warn)' }}>
          {health.loading ? 'checking…' : health.aiConfigured ? 'server side ✓' : 'missing'}
        </span>
      </div>

      <div className="setting">
        <span>Erase local data</span>
        <button
          type="button"
          className="mini-btn mini-btn--danger"
          onClick={() => { clearState(); onReset(); }}
        >
          Reset
        </button>
      </div>
    </div>
  );
}
