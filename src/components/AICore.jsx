import { useEffect, useRef } from 'react';

/**
 * Holographic AI core: layered rings, orbiting particles and a pulsing
 * plasma sphere on a canvas. Motion and brightness follow the assistant
 * state (idle / thinking / listening / speaking).
 */
export default function AICore({ state = 'idle', level = 0, className = '' }) {
  const canvasRef = useRef(null);
  const stateRef = useRef({ state, level });
  stateRef.current = { state, level };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const context = canvas.getContext('2d');
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = 0;
    let height = 0;
    let dpr = 1;
    let frame = 0;
    let running = true;

    const particles = Array.from({ length: 46 }, (_, index) => ({
      angle: (index / 46) * Math.PI * 2,
      radius: 0.42 + Math.random() * 0.5,
      speed: 0.12 + Math.random() * 0.4,
      size: 0.7 + Math.random() * 1.7,
      tilt: Math.random() * Math.PI,
      hue: Math.random() > 0.55 ? 'cyan' : 'blue',
    }));

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);

    const draw = (time) => {
      if (!running) return;
      const { state: mode, level: amp } = stateRef.current;
      const t = reduceMotion ? 0 : time / 1000;

      const energy = mode === 'thinking' ? 1 : mode === 'speaking' ? 0.75 + amp : mode === 'listening' ? 0.55 + amp * 1.2 : 0.4;
      const spin = mode === 'thinking' ? 1.5 : mode === 'speaking' ? 1.05 : 0.45;

      context.clearRect(0, 0, width, height);

      const cx = width / 2;
      const cy = height / 2;
      const unit = Math.min(width / 3.2, height / 1.25);
      const radius = unit * 0.36;
      const pulse = 1 + Math.sin(t * (1.6 + energy)) * 0.035 * (1 + energy);

      // ambient halo
      const halo = context.createRadialGradient(cx, cy, radius * 0.2, cx, cy, radius * 2.6);
      halo.addColorStop(0, `rgba(90, 226, 255, ${0.24 + energy * 0.14})`);
      halo.addColorStop(0.45, 'rgba(48, 130, 255, 0.09)');
      halo.addColorStop(1, 'rgba(4, 10, 24, 0)');
      context.fillStyle = halo;
      context.fillRect(0, 0, width, height);

      // orbital rings
      const rings = [
        { rx: radius * 2.25, ry: radius * 0.62, tilt: -0.32, speed: 0.5, dash: [2, 7], alpha: 0.5 },
        { rx: radius * 1.9, ry: radius * 1.9, tilt: 0.15, speed: -0.32, dash: [1, 9], alpha: 0.38 },
        { rx: radius * 1.5, ry: radius * 0.44, tilt: 0.42, speed: 0.8, dash: [16, 10], alpha: 0.6 },
      ];

      rings.forEach((ring, index) => {
        context.save();
        context.translate(cx, cy);
        context.rotate(ring.tilt + (reduceMotion ? 0 : t * ring.speed * spin * 0.2));
        context.beginPath();
        context.setLineDash(ring.dash);
        context.lineWidth = 1.1;
        context.strokeStyle = `rgba(110, 224, 255, ${ring.alpha * (0.7 + energy * 0.35)})`;
        context.shadowColor = 'rgba(34, 224, 255, 0.55)';
        context.shadowBlur = 10 + energy * 12;
        context.ellipse(0, 0, ring.rx * pulse, ring.ry * pulse, 0, 0, Math.PI * 2);
        context.stroke();
        context.restore();

        // travelling arc on each ring
        context.save();
        context.translate(cx, cy);
        context.rotate(ring.tilt);
        const arcAngle = t * (0.8 + index * 0.4) * spin;
        context.beginPath();
        context.setLineDash([]);
        context.lineWidth = 1.8;
        context.strokeStyle = `rgba(150, 240, 255, ${0.35 + energy * 0.4})`;
        context.shadowColor = 'rgba(34, 224, 255, 0.8)';
        context.shadowBlur = 14;
        context.ellipse(0, 0, ring.rx * pulse, ring.ry * pulse, 0, arcAngle, arcAngle + 0.7);
        context.stroke();
        context.restore();
      });

      // particles
      particles.forEach((particle) => {
        const angle = particle.angle + t * particle.speed * spin;
        const orbit = radius * particle.radius * 2.2 * pulse;
        const x = cx + Math.cos(angle) * orbit;
        const y = cy + Math.sin(angle + particle.tilt) * orbit * 0.55;
        const alpha = 0.18 + energy * 0.5;
        context.beginPath();
        context.fillStyle = particle.hue === 'cyan'
          ? `rgba(140, 240, 255, ${alpha})`
          : `rgba(120, 170, 255, ${alpha * 0.9})`;
        context.shadowColor = particle.hue === 'cyan' ? 'rgba(34, 224, 255, 0.9)' : 'rgba(59, 130, 246, 0.9)';
        context.shadowBlur = 8;
        context.arc(x, y, particle.size, 0, Math.PI * 2);
        context.fill();
      });

      // plasma sphere
      const sphere = context.createRadialGradient(
        cx - radius * 0.28, cy - radius * 0.32, radius * 0.12,
        cx, cy, radius * (1 + (mode === 'thinking' ? 0.05 : 0)),
      );
      sphere.addColorStop(0, 'rgba(240, 253, 255, 0.98)');
      sphere.addColorStop(0.28, `rgba(120, 232, 255, ${0.85})`);
      sphere.addColorStop(0.62, `rgba(40, 130, 235, ${0.55 + energy * 0.15})`);
      sphere.addColorStop(1, 'rgba(9, 30, 74, 0.06)');
      context.beginPath();
      context.fillStyle = sphere;
      context.shadowColor = 'rgba(34, 200, 255, 0.75)';
      context.shadowBlur = 34 + energy * 26;
      context.arc(cx, cy, radius * pulse, 0, Math.PI * 2);
      context.fill();

      // inner filament
      context.shadowBlur = 0;
      context.beginPath();
      context.strokeStyle = `rgba(255, 255, 255, ${0.25 + energy * 0.3})`;
      context.lineWidth = 1;
      for (let i = 0; i < 3; i += 1) {
        const a = t * (0.6 + i * 0.3) * spin + i;
        context.beginPath();
        context.ellipse(cx, cy, radius * (0.55 + i * 0.16), radius * (0.2 + i * 0.1), a, 0, Math.PI * 2);
        context.stroke();
      }

      // equaliser ticks when active
      if (mode !== 'idle' || amp > 0.02) {
        const bars = 28;
        for (let i = 0; i < bars; i += 1) {
          const angle = (i / bars) * Math.PI * 2 - Math.PI / 2;
          const wobble = Math.abs(Math.sin(t * 2.4 + i * 0.7));
          const length = radius * (0.12 + (amp * 0.5 + energy * 0.12) * wobble);
          const inner = radius * 1.28;
          context.beginPath();
          context.strokeStyle = `rgba(130, 235, 255, ${0.18 + amp * 0.5})`;
          context.lineWidth = 1.4;
          context.moveTo(cx + Math.cos(angle) * inner, cy + Math.sin(angle) * inner * 0.55);
          context.lineTo(cx + Math.cos(angle) * (inner + length), cy + Math.sin(angle) * (inner + length) * 0.55);
          context.stroke();
        }
      }

      frame = requestAnimationFrame(draw);
    };

    frame = requestAnimationFrame(draw);
    return () => {
      running = false;
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, []);

  return <canvas ref={canvasRef} className={`core-canvas ${className}`} />;
}
