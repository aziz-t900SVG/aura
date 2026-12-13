import { useEffect, useState } from 'react';

const KEY = 'aura.scratch.v1';

export default function Scratchpad() {
  const [text, setText] = useState(() => {
    try { return localStorage.getItem(KEY) || ''; } catch { return ''; }
  });
  const [saved, setSaved] = useState(true);

  useEffect(() => {
    setSaved(false);
    const timer = setTimeout(() => {
      try { localStorage.setItem(KEY, text); } catch { /* storage unavailable */ }
      setSaved(true);
    }, 400);
    return () => clearTimeout(timer);
  }, [text]);

  return (
    <div>
      <textarea
        className="scratch"
        value={text}
        onChange={(event) => setText(event.target.value)}
        placeholder="Quick notes, formulas, reminders…"
        aria-label="Scratchpad"
        maxLength={20000}
      />
      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 6, fontSize: 10.5, color: 'var(--text-faint)', fontFamily: 'var(--font-mono)' }}>
        <span>{text.length} chars</span>
        <span>{saved ? 'saved locally' : 'saving…'}</span>
      </div>
    </div>
  );
}
