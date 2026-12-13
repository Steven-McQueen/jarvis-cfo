/*
 * DataStrata: an isometric stack of thin planes that breathe apart and
 * together. Each plane is one layer of data (prices, filings, news, notes) and
 * the top plane, ruled like a page, is the report that sits on them.
 *
 * Jarvis CFO: inspired by the "layers" variant of ThreeUI's DiagnosticsPanel
 * (MIT, Meng To), drawn as a white line diagram on graphite in the Agentlab
 * manner. Rewritten as a React canvas with our tokens and optional
 * labels with leader lines; no iframe or CDN scripts. Pauses off screen, in a
 * hidden tab, and holds still for reduced motion.
 */
import { useEffect, useRef } from 'react';
import { cn } from '@/lib/utils';

export interface DataStrataProps {
  /** Labels from top to bottom. The first is the ruled "report" plane. */
  layers?: string[];
  /** Plane size multiplier. */
  size?: number;
  /** Breathing speed multiplier. */
  speed?: number;
  /** Overall opacity, 0 to 1. */
  opacity?: number;
  /** Draw labels and leader lines to the right of the stack. */
  labelled?: boolean;
  className?: string;
}

const ISO = Math.PI / 6;
const project = (x: number, y: number, z: number) => ({
  x: (x - z) * Math.cos(ISO),
  y: y + (x + z) * Math.sin(ISO),
});

function token(el: HTMLElement, name: string, alpha = 1): string {
  const raw = getComputedStyle(el).getPropertyValue(name).trim();
  return raw ? `hsl(${raw} / ${alpha})` : `rgba(255,255,255,${alpha})`;
}

export function DataStrata({
  layers = ['Report', 'Your notes', 'News', 'Filings', 'Prices'],
  size = 1,
  speed = 1,
  opacity = 1,
  labelled = true,
  className,
}: DataStrataProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // A stable key, so a new array with the same labels does not restart the loop.
  const layerKey = layers.join('\u0001');

  useEffect(() => {
    const names = layerKey.split('\u0001');
    const host = hostRef.current;
    const canvas = canvasRef.current;
    if (!host || !canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    // White line drawing on graphite: the report plane is the brightest line.
    const top = token(host, '--foreground', 0.85 * opacity);
    const topRule = token(host, '--foreground', 0.16 * opacity);
    const topFrame = token(host, '--foreground', 0.4 * opacity);
    const line = token(host, '--foreground', 0.2 * opacity);
    const tether = token(host, '--foreground', 0.12 * opacity);
    const fill = token(host, '--graphite-lo', 0.94);
    const ink = token(host, '--muted-foreground', opacity);
    const topInk = token(host, '--foreground', opacity);
    const labelFont = getComputedStyle(host).getPropertyValue('--font-body').trim() || 'sans-serif';

    let width = 0;
    let height = 0;
    let raf = 0;
    let visible = true;
    let clock = 0;
    let last = performance.now();

    const fit = () => {
      const rect = host.getBoundingClientRect();
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const draw = (t: number) => {
      ctx.clearRect(0, 0, width, height);
      const count = names.length;
      // Fit the whole stack: one diamond is 2 * half tall, each layer adds 0.46 * half.
      const half = Math.min(width * (labelled ? 0.19 : 0.3), height / (2.5 + (count - 1) * 0.46)) * size;
      const gap = half * 0.46;
      const cx = labelled ? width * 0.4 : width / 2;
      const cy = height / 2;
      const offsetY = (i: number) => i * gap - ((count - 1) * gap) / 2 + Math.sin(t + i * 0.45) * gap * 0.12;

      ctx.save();
      ctx.translate(cx, cy);
      ctx.lineWidth = 1;

      for (let i = count - 1; i >= 0; i--) {
        const y = offsetY(i);
        const a = project(-half, y, -half);
        const b = project(half, y, -half);
        const c = project(half, y, half);
        const d = project(-half, y, half);

        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.lineTo(c.x, c.y);
        ctx.lineTo(d.x, d.y);
        ctx.closePath();
        ctx.fillStyle = fill;
        ctx.fill();
        ctx.strokeStyle = i === 0 ? top : line;
        ctx.stroke();

        if (i === 0) {
          // The report plane: a framed, ruled page in the middle of the top plane.
          const inner = half * 0.56;
          const p1 = project(-inner, y, -inner);
          const p2 = project(inner, y, -inner);
          const p3 = project(inner, y, inner);
          const p4 = project(-inner, y, inner);
          ctx.beginPath();
          ctx.moveTo(p1.x, p1.y);
          ctx.lineTo(p2.x, p2.y);
          ctx.lineTo(p3.x, p3.y);
          ctx.lineTo(p4.x, p4.y);
          ctx.closePath();
          ctx.strokeStyle = topFrame;
          ctx.stroke();
          ctx.save();
          ctx.clip();
          ctx.strokeStyle = topRule;
          for (let k = -inner; k < inner; k += Math.max(3, inner / 9)) {
            const s = project(-inner, y, k);
            const e = project(inner, y, k);
            ctx.beginPath();
            ctx.moveTo(s.x, s.y);
            ctx.lineTo(e.x, e.y);
            ctx.stroke();
          }
          ctx.restore();
        }

        if (i < count - 1) {
          // Dashed tethers from this plane's corners to the one below.
          const below = offsetY(i + 1);
          const a2 = project(-half, below, -half);
          const c2 = project(half, below, half);
          ctx.setLineDash([2, 3]);
          ctx.strokeStyle = tether;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(a2.x, a2.y);
          ctx.moveTo(c.x, c.y);
          ctx.lineTo(c2.x, c2.y);
          ctx.stroke();
          ctx.setLineDash([]);
        }

        if (labelled) {
          const edge = project(half, y, -half);
          const tx = half * 2.05;
          ctx.strokeStyle = tether;
          ctx.beginPath();
          ctx.moveTo(edge.x + 6, edge.y);
          ctx.lineTo(tx - 8, edge.y);
          ctx.stroke();
          ctx.fillStyle = i === 0 ? topInk : ink;
          ctx.font = `500 12.5px ${labelFont}`;
          ctx.textBaseline = 'middle';
          ctx.fillText(names[i], tx, edge.y);
        }
      }
      ctx.restore();
    };

    const loop = (now: number) => {
      raf = 0;
      clock += Math.min(0.05, (now - last) / 1000) * speed;
      last = now;
      draw(clock);
      if (visible && !document.hidden) raf = requestAnimationFrame(loop);
    };

    const start = () => {
      if (still) {
        draw(0);
        return;
      }
      if (!raf && visible && !document.hidden) {
        last = performance.now();
        raf = requestAnimationFrame(loop);
      }
    };

    fit();
    start();
    const resizer = new ResizeObserver(() => {
      fit();
      draw(clock);
    });
    resizer.observe(host);
    const watcher = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      start();
    });
    watcher.observe(host);
    document.addEventListener('visibilitychange', start);

    return () => {
      cancelAnimationFrame(raf);
      resizer.disconnect();
      watcher.disconnect();
      document.removeEventListener('visibilitychange', start);
    };
  }, [layerKey, size, speed, opacity, labelled]);

  return (
    <div ref={hostRef} aria-hidden="true" className={cn('relative h-full w-full', className)}>
      <canvas ref={canvasRef} className="block h-full w-full" />
    </div>
  );
}

export default DataStrata;
