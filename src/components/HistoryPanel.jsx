import { PlusIcon, TrashIcon } from './Icons.jsx';
import { relativeTime } from '../lib/format.js';

export default function HistoryPanel({ conversations, activeId, onSelect, onNew, onDelete }) {
  return (
    <div className="card">
      <div className="card__head">
        <span>Chat history</span>
        <span className="spacer" />
        <button type="button" className="mini-btn" onClick={onNew} title="New conversation">
          <PlusIcon width={12} height={12} style={{ verticalAlign: '-2px' }} /> New
        </button>
      </div>
      <div className="history">
        {conversations.length === 0 ? <div className="history__empty">No conversations yet.</div> : null}
        {conversations.map((conversation) => (
          <div key={conversation.id} style={{ display: 'flex', gap: 4 }}>
            <button
              type="button"
              className="history__item"
              aria-current={conversation.id === activeId}
              onClick={() => onSelect(conversation.id)}
              title={conversation.title}
            >
              <span className="history__title">{conversation.title}</span>
              <span className="history__time">{relativeTime(conversation.updatedAt || conversation.createdAt)}</span>
            </button>
            <button
              type="button"
              className="icon-btn"
              style={{ width: 28, height: 28, flex: 'none', border: 'none', background: 'none' }}
              onClick={() => onDelete(conversation.id)}
              title="Delete conversation"
            >
              <TrashIcon width={13} height={13} />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
