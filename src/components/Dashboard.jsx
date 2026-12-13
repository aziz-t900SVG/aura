import AICore from './AICore.jsx';
import HistoryPanel from './HistoryPanel.jsx';
import Calculator from './Calculator.jsx';
import Scratchpad from './Scratchpad.jsx';
import Clock from './Clock.jsx';
import SettingsPanel from './SettingsPanel.jsx';

const STATUS_LABEL = { idle: 'standby', thinking: 'reasoning', listening: 'listening', speaking: 'speaking' };

export default function Dashboard({
  status,
  level,
  conversations,
  activeId,
  onSelect,
  onNew,
  onDelete,
  settings,
  setSettings,
  health,
  onReset,
}) {
  return (
    <div className="dash">
      <div className="card">
        <div className="card__head">
          <span>AI core</span>
          <span className="spacer" />
          <span style={{ color: 'var(--cyan)' }}>{STATUS_LABEL[status] || 'standby'}</span>
        </div>
        <div className="core-wrap" style={{ height: 116 }}>
          <AICore state={status} level={level} />
        </div>
        <div className="clock__meta">
          <span>neural link</span>
          <span style={{ color: health.aiConfigured ? 'var(--ok)' : 'var(--warn)' }}>
            {health.loading ? '…' : health.aiConfigured ? 'stable' : 'awaiting key'}
          </span>
        </div>
      </div>

      <HistoryPanel
        conversations={conversations}
        activeId={activeId}
        onSelect={onSelect}
        onNew={onNew}
        onDelete={onDelete}
      />

      <div className="card">
        <div className="card__head"><span>Calculator</span></div>
        <Calculator />
      </div>

      <div className="card">
        <div className="card__head"><span>Scratchpad</span></div>
        <Scratchpad />
      </div>

      <div className="card">
        <div className="card__head"><span>Local time</span></div>
        <Clock />
      </div>

      <SettingsPanel settings={settings} setSettings={setSettings} health={health} onReset={onReset} />
    </div>
  );
}
