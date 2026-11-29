import { useEffect, useRef } from 'react';

/**
 * Hero background: luminous streams that flow up and to the right (the logo's
 * rising line, repeated), bending toward the cursor. Canvas 2D, no dependencies.
 * Pauses when off screen or when the tab is hidden; static frame for reduced motion.
 */
export function HeroStream() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext('2d')!;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const green = getComputedStyle(document.documentElement).getPropertyValue('--primary').trim() || '145 70% 50%';
    const col = (a: number) => `hsl(${green} / ${a})`;
    let w = 0, h = 0, dpr = 1, raf = 0, running = false, visible = true;
    const mouse = { x: -9999, y: -9999, active: false };

    type P = { lane: number; t: number; speed: number; size: number; hue: number };
    const LANES = 15;
    const ps: P[] = [];
    for (let i = 0; i < 230; i++) {
      ps.push({ lane: Math.floor(Math.random() * LANES), t: Math.random(), speed: 0.045 + Math.random() * 0.07, size: 0.6 + Math.random() * 1.3, hue: Math.random() });
    }

    const resize = () => {
      const r = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = r.width; h = r.height;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    // Position along a lane: a rising curve with a slow wave, lanes fan out vertically.
    const pos = (lane: number, t: number, time: number) => {
      const spread = (lane - (LANES - 1) / 2) / LANES;
      const x = -0.05 * w + t * 1.1 * w;
      const base = h * 0.78 - t * h * 0.5;
      const wave = Math.sin(t * 7 + lane * 0.6 + time * 0.6) * h * 0.035 * (0.4 + t);
      let y = base + wave + spread * h * (0.38 - t * 0.2);
      if (mouse.active) {
        const dx = mouse.x - x, dy = mouse.y - y;
        const d2 = dx * dx + dy * dy, R = 190;
        if (d2 < R * R) {
          const f = (1 - Math.sqrt(d2) / R) ** 2;
          y += dy * 0.35 * f;
        }
      }
      return [x, y] as const;
    };

    const frame = (ms: number) => {
      const time = ms / 1000;
      ctx.globalCompositeOperation = 'destination-out';
      ctx.fillStyle = 'rgba(0,0,0,0.13)';
      ctx.fillRect(0, 0, w, h);
      ctx.globalCompositeOperation = 'lighter';
      for (const p of ps) {
        const [x0, y0] = pos(p.lane, p.t, time);
        p.t += (p.speed / 60) * 0.55;
        if (p.t > 1.05) { p.t = -0.02; p.lane = Math.floor(Math.random() * LANES); }
        const [x1, y1] = pos(p.lane, p.t, time);
        const fade = Math.min(1, Math.max(0, p.t * 4)) * Math.min(1, (1.05 - p.t) * 5);
        ctx.strokeStyle = col(0.12 + 0.55 * fade * (0.5 + p.hue * 0.5));
        ctx.lineWidth = p.size;
        ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
      }
    };

    const loop = (ms: number) => { frame(ms); raf = requestAnimationFrame(loop); };
    const start = () => { if (!running && visible && !document.hidden && !reduce) { running = true; raf = requestAnimationFrame(loop); } };
    const stop = () => { running = false; cancelAnimationFrame(raf); };

    resize();
    if (reduce) { for (let i = 0; i < 160; i++) frame(i * 90); }
    const ro = new ResizeObserver(resize); ro.observe(canvas);
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) start(); else stop(); });
    io.observe(canvas);
    const onVis = () => { if (document.hidden) stop(); else start(); };
    document.addEventListener('visibilitychange', onVis);
    const onMove = (e: PointerEvent) => { const r = canvas.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; mouse.active = mouse.y > -50 && mouse.y < h + 50; };
    window.addEventListener('pointermove', onMove);
    start();
    return () => { stop(); ro.disconnect(); io.disconnect(); document.removeEventListener('visibilitychange', onVis); window.removeEventListener('pointermove', onMove); };
  }, []);

  return <canvas ref={ref} className="absolute inset-0 h-full w-full" aria-hidden="true" />;
}
