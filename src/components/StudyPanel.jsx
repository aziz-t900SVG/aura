import { useState } from 'react';
import { SendIcon, SparkIcon } from './Icons.jsx';

export const STUDY_MODES = [
  {
    id: 'explain-math',
    title: 'Mathematics',
    desc: 'Step-by-step solutions with rules and formulas.',
    placeholder: 'Solve 2x² − 5x − 3 = 0 and explain each step.',
  },
  {
    id: 'explain-science',
    title: 'Science',
    desc: 'Mechanisms, laws and a concrete example.',
    placeholder: 'Why does a helium balloon rise but a hot-air balloon need fire?',
  },
  {
    id: 'homework',
    title: 'Homework tutor',
    desc: 'Guided teaching instead of handing over answers.',
    placeholder: 'Help me with this problem: A car accelerates from 0 to 27 m/s in 6 s. What distance does it cover?',
  },
  {
    id: 'summarize',
    title: 'Summarize',
    desc: 'Gist, key points, then caveats.',
    placeholder: 'Paste a long text, article or your notes here to summarise.',
  },
  {
    id: 'questions',
    title: 'Study questions',
    desc: 'Practice set by difficulty, answers at the end.',
    placeholder: 'Make study questions on photosynthesis for a 10th-grade class.',
  },
];

export default function StudyPanel({ mode, setMode, onSubmit, status, aiConfigured }) {
  const active = STUDY_MODES.find((item) => item.id === mode) || STUDY_MODES[0];
  const [text, setText] = useState('');
  const busy = status === 'thinking';

  const run = () => {
    const value = text.trim();
    if (!value || busy) return;
    onSubmit(value, active.id);
    setText('');
  };

  return (
    <div className="study">
      <div className="mode-grid">
        {STUDY_MODES.map((item) => (
          <button
            key={item.id}
            type="button"
            className="mode-card"
            aria-pressed={item.id === active.id}
            onClick={() => setMode(item.id)}
          >
            <span className="mode-card__title"><SparkIcon width={15} height={15} />{item.title}</span>
            <span className="mode-card__desc">{item.desc}</span>
          </button>
        ))}
      </div>

      <textarea
        value={text}
        onChange={(event) => setText(event.target.value)}
        placeholder={active.placeholder}
        maxLength={4000}
        aria-label={`${active.title} input`}
      />

      <div className="row">
        <button type="button" className="btn btn--primary" onClick={run} disabled={!text.trim() || busy}>
          <SendIcon />
          {busy ? 'Working…' : `Run ${active.title}`}
        </button>
        <button type="button" className="btn" onClick={() => setText(active.placeholder)}>Use example</button>
        <span style={{ fontSize: 11.5, color: 'var(--text-faint)' }}>
          The answer opens in the Chat panel with this mode's teaching style.
        </span>
      </div>

      {!aiConfigured ? (
        <div className="note">
          <span><strong>Setup needed.</strong> Study answers need the server's OpenAI credential.</span>
        </div>
      ) : null}
    </div>
  );
}
