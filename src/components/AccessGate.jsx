import { useState } from 'react';
import { CoreMark } from './Icons.jsx';
import { submitAccessCode } from '../lib/api.js';

/** Shown only when the server has ACCESS_CODE set and this visitor has not entered it. */
export default function AccessGate({ onUnlocked }) {
  const [code, setCode] = useState('');
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    if (!code.trim() || busy) return;
    setBusy(true);
    setError(null);
    try {
      await submitAccessCode(code.trim());
      onUnlocked?.();
    } catch (caught) {
      setError(caught?.message || 'That code did not work.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="gate">
      <form className="gate__card" onSubmit={submit}>
        <CoreMark className="gate__mark" />
        <h1 className="brand__name" style={{ fontSize: 26, letterSpacing: '0.3em' }}>AURA</h1>
        <p className="gate__sub">
          This core is protected. Enter the access code to continue.
          <br />
          هذه الواجهة محمية — أدخل كود الدخول.
        </p>
        <input
          className="gate__input"
          type="password"
          value={code}
          onChange={(event) => setCode(event.target.value)}
          placeholder="Access code / كود الدخول"
          aria-label="Access code"
        />
        {error ? <div className="note note--error" style={{ marginTop: 12 }}><span>{error}</span></div> : null}
        <button
          type="submit"
          className="btn btn--primary"
          style={{ marginTop: 16, width: '100%', justifyContent: 'center' }}
          disabled={busy || !code.trim()}
        >
          {busy ? 'Checking…' : 'Unlock'}
        </button>
      </form>
    </div>
  );
}
