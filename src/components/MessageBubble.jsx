import { memo } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';

const Markdown = memo(function Markdown({ text }) {
  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm, remarkMath]}
      rehypePlugins={[rehypeKatex]}
      components={{
        a: ({ node, ...props }) => <a {...props} target="_blank" rel="noreferrer noopener" />,
      }}
    >
      {text}
    </ReactMarkdown>
  );
});

function MessageBubble({ message, streaming = false }) {
  const isUser = message.role === 'user';
  const time = new Date(message.at || Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  return (
    <article className={`msg ${isUser ? 'msg--user' : ''}`}>
      <div className="msg__avatar" aria-hidden="true">{isUser ? 'YOU' : 'AE'}</div>
      <div className="msg__body">
        <div className="msg__meta">
          <span>{isUser ? 'You' : 'AURA'}</span>
          <span>·</span>
          <span>{time}</span>
          {message.mode && message.mode !== 'chat' && !isUser ? (<><span>·</span><span>{message.mode}</span></>) : null}
        </div>
        <div className="msg__bubble">
          {message.image ? <img className="msg__image" src={message.image} alt="Frame captured from the camera" /> : null}
          {isUser
            ? <p>{message.content}</p>
            : <Markdown text={message.content} />}
          {streaming ? <span className="caret" /> : null}
        </div>
      </div>
    </article>
  );
}

export default memo(MessageBubble);
