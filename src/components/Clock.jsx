import { useEffect, useState } from 'react';
import { clockParts } from '../lib/format.js';

export default function Clock() {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const { time, day, zone, utc } = clockParts(now);

  return (
    <div>
      <div className="clock__time">{time}</div>
      <div className="clock__meta">
        <span>{day}</span>
        <span title={zone}>{zone.length > 18 ? `${zone.slice(0, 18)}…` : zone}</span>
      </div>
      <div className="clock__meta">
        <span>UTC</span>
        <span>{utc}</span>
      </div>
    </div>
  );
}
