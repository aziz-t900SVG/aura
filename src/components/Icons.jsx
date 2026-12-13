const base = {
  width: 18,
  height: 18,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.6,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
};

export const ChatIcon = (props) => (
  <svg {...base} {...props}><path d="M21 11.5a8.4 8.4 0 0 1-9 8.4 9.7 9.7 0 0 1-3-.5L4 21l1.3-4a8.3 8.3 0 0 1-1.3-4.5 8.4 8.4 0 0 1 8.5-8.4 8.4 8.4 0 0 1 8.5 8.4Z" /></svg>
);

export const MicIcon = (props) => (
  <svg {...base} {...props}><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3M8 21h8" /></svg>
);

export const CameraIcon = (props) => (
  <svg {...base} {...props}><path d="M4 8h2.5L8 6h8l1.5 2H20a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1Z" /><circle cx="12" cy="13" r="3.4" /></svg>
);

export const BookIcon = (props) => (
  <svg {...base} {...props}><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5V5.5Z" /><path d="M4 20.5A2.5 2.5 0 0 1 6.5 18H20v3H6.5" /></svg>
);

export const GridIcon = (props) => (
  <svg {...base} {...props}><rect x="3" y="3" width="7" height="7" rx="1.6" /><rect x="14" y="3" width="7" height="7" rx="1.6" /><rect x="3" y="14" width="7" height="7" rx="1.6" /><rect x="14" y="14" width="7" height="7" rx="1.6" /></svg>
);

export const SendIcon = (props) => (
  <svg {...base} {...props}><path d="M4.5 12 20 4.5 15 20l-3.6-6.4L4.5 12Z" /></svg>
);

export const StopIcon = (props) => (
  <svg {...base} {...props}><rect x="7" y="7" width="10" height="10" rx="2" /></svg>
);

export const TrashIcon = (props) => (
  <svg {...base} {...props}><path d="M4 7h16M9 7V5h6v2M6 7l1 13h10l1-13M10 11v6M14 11v6" /></svg>
);

export const PlusIcon = (props) => (
  <svg {...base} {...props}><path d="M12 5v14M5 12h14" /></svg>
);

export const SparkIcon = (props) => (
  <svg {...base} {...props}><path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M18 6l-2.5 2.5M8.5 15.5 6 18" /><circle cx="12" cy="12" r="2.6" /></svg>
);

export const AlertIcon = (props) => (
  <svg {...base} {...props}><path d="M12 3.5 21 19H3L12 3.5Z" /><path d="M12 10v4M12 16.6v.1" /></svg>
);

export const SettingsIcon = (props) => (
  <svg {...base} {...props}><circle cx="12" cy="12" r="3" /><path d="M19.4 14.5a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-1.8-.3 1.6 1.6 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.2a1.6 1.6 0 0 0-1-1.5 1.6 1.6 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0 .3-1.8 1.6 1.6 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.2a1.6 1.6 0 0 0 1.5-1 1.6 1.6 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 1.8.3H9a1.6 1.6 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.2a1.6 1.6 0 0 0 1 1.5 1.6 1.6 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0-.3 1.8V9a1.6 1.6 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.2a1.6 1.6 0 0 0-1.4 1Z" /></svg>
);

export const CloseIcon = (props) => (
  <svg {...base} {...props}><path d="M6 6l12 12M18 6 6 18" /></svg>
);

export const SpeakerIcon = (props) => (
  <svg {...base} {...props}><path d="M4 9v6h3l5 4V5L7 9H4Z" /><path d="M16 9.5a3.5 3.5 0 0 1 0 5M18.5 7a7 7 0 0 1 0 10" /></svg>
);

export const SpeakerOffIcon = (props) => (
  <svg {...base} {...props}><path d="M4 9v6h3l5 4V5L7 9H4Z" /><path d="M16.5 10.5 21 15M21 10.5 16.5 15" /></svg>
);

export const ImageIcon = (props) => (
  <svg {...base} {...props}><rect x="3" y="4" width="18" height="16" rx="2.4" /><circle cx="8.5" cy="9.5" r="1.6" /><path d="m4 17 5-5 4 4 3-2.5 4 3.5" /></svg>
);

export const CoreMark = (props) => (
  <svg viewBox="0 0 48 48" className={props.className} aria-hidden="true">
    <defs>
      <linearGradient id="coremark" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#22e0ff" /><stop offset="1" stopColor="#3b82f6" />
      </linearGradient>
    </defs>
    <circle cx="24" cy="24" r="20" fill="none" stroke="url(#coremark)" strokeWidth="1.2" opacity="0.35" strokeDasharray="4 6" />
    <ellipse cx="24" cy="24" rx="20" ry="8" fill="none" stroke="url(#coremark)" strokeWidth="1.1" opacity="0.5" />
    <ellipse cx="24" cy="24" rx="8" ry="20" fill="none" stroke="url(#coremark)" strokeWidth="1.1" opacity="0.5" />
    <circle cx="24" cy="24" r="7.5" fill="none" stroke="url(#coremark)" strokeWidth="1.8" />
    <circle cx="24" cy="24" r="3.2" fill="url(#coremark)" />
  </svg>
);
