import { useEffect, useRef } from 'react';

/** Live microphone waveform (time domain) with an idle sine fallback. */
export default function Waveform({ analyserRef, active }) {
  const canvasRef = useRef(null);
  const activeRef = useRef(active);
  activeRef.current = active;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const context = canvas.getContext('2d');
    let frame = 0;
    let running = true;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);

    const draw = (time) => {
      if (!running) return;
      const rect = canvas.getBoundingClientRect();
      const width = rect.width;
      const height = rect.height;
      context.clearRect(0, 0, width, height);

      const analyser = analyserRef.current;
      const mid = height / 2;
      const bars = 64;
      const step = width / bars;

      let values;
      if (analyser && activeRef.current) {
        const data = new Uint8Array(analyser.fftSize);
        analyser.getByteTimeDomainData(data);
        values = Array.from({ length: bars }, (_, i) => {
          const index = Math.floor((i / bars) * data.length);
          return (data[index] - 128) / 128;
        });
      } else {
        const t = time / 1000;
        values = Array.from({ length: bars }, (_, i) => Math.sin(i * 0.32 + t * 1.6) * 0.08);
      }

      const gradient = context.createLinearGradient(0, 0, width, 0);
      gradient.addColorStop(0, 'rgba(34, 224, 255, 0.15)');
      gradient.addColorStop(0.5, 'rgba(120, 240, 255, 0.95)');
      gradient.addColorStop(1, 'rgba(59, 130, 246, 0.15)');

      context.strokeStyle = gradient;
      context.lineWidth = 2;
      context.shadowColor = 'rgba(34, 224, 255, 0.65)';
      context.shadowBlur = 14;
      context.beginPath();
      for (let i = 0; i < bars; i += 1) {
        const x = i * step + step / 2;
        const amplitude = Math.max(-0.95, Math.min(0.95, values[i] * 2.4));
        const y = mid + amplitude * (height * 0.42);
        if (i === 0) context.moveTo(x, y);
        else context.lineTo(x, y);
      }
      context.stroke();

      context.shadowBlur = 0;
      context.strokeStyle = 'rgba(34, 224, 255, 0.14)';
      context.lineWidth = 1;
      context.beginPath();
      context.moveTo(0, mid);
      context.lineTo(width, mid);
      context.stroke();

      frame = requestAnimationFrame(draw);
    };

    frame = requestAnimationFrame(draw);
    return () => {
      running = false;
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [analyserRef]);

  return <canvas ref={canvasRef} />;
}
