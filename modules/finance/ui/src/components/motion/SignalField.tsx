/*
 * SignalField: a slow constellation of nodes joined by thin links, drawn on a
 * 2D canvas. Used behind "intelligence" moments (welcome hero, sign-in, the
 * section about how sources connect). Nodes drift, links fade with distance and
 * the pointer pulls nearby nodes in a little.
 *
 * Jarvis CFO: inspired by ThreeUI's ConstellationField (MIT, Meng To). Rewritten
 * as a native React canvas (no iframe, no CDN scripts) so it works offline. The
 * colour comes from a token in index.css; tone "frost" matches the hue={-180}
 * look Andreas picked. It stops drawing when off screen or in a hidden tab and
 * holds one still frame when the person prefers reduced motion.
 */
import { useEffect, useRef } from 'react';
import { cn } from '@/lib/utils';

export interface SignalFieldProps {
  /** Which colour token to draw with. */
  tone?: 'frost' | 'ember' | 'foreground';
  /** Drift speed multiplier (1 = calm). */
  speed?: number;
  /** Node size multiplier. */
  size?: number;
  /** Link line width in CSS pixels. */
  strokeWidth?: number;
  /** Link reach multiplier (1 = 150 px). */
  reach?: number;
  /** Node count multiplier (1 = about one node per 15 000 square pixels). */
  density?: number;
  /** Overall opacity, 0 to 1. */
  opacity?: number;
  /** Pull nodes toward the pointer. */
  interactive?: boolean;
  className?: string;
}

interface Node {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  phase: number;
}

const TONE_TOKEN: Record<NonNullable<SignalFieldProps['tone']>, string> = {
  frost: '--frost',
  ember: '--ember',
  foreground: '--foreground',
};

const BASE_REACH = 150;
const AREA_PER_NODE = 15000;
const MAX_NODES = 110;

function readTone(el: HTMLElement, token: string): string {
  const raw = getComputedStyle(el).getPropertyValue(token).trim();
  return raw ? `hsl(${raw})` : 'hsl(222 70% 72%)';
}

export function SignalField({
  tone = 'frost',
  speed = 1,
  size = 1,
  strokeWidth = 1,
  reach = 1,
  density = 1,
  opacity = 1,
  interactive = true,
  className,
}: SignalFieldProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    const canvas = canvasRef.current;
    if (!host || !canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const color = readTone(host, TONE_TOKEN[tone]);
    const linkReach = BASE_REACH * reach;
    let nodes: Node[] = [];
    let width = 0;
    let height = 0;
    let raf = 0;
    let visible = true;
    const pointer = { x: -9999, y: -9999 };

    const seedNodes = () => {
      const count = Math.min(MAX_NODES, Math.round(((width * height) / AREA_PER_NODE) * density));
      nodes = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.28,
        vy: (Math.random() - 0.5) * 0.28,
        r: (Math.random() * 1.6 + 1.1) * size,
        phase: Math.random() * Math.PI * 2,
      }));
    };

    const fit = () => {
      const rect = host.getBoundingClientRect();
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      seedNodes();
    };

    const draw = (t: number) => {
      ctx.clearRect(0, 0, width, height);
      ctx.strokeStyle = color;
      ctx.fillStyle = color;
      ctx.lineWidth = strokeWidth;

      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i];
        for (let j = i + 1; j < nodes.length; j++) {
          const b = nodes[j];
          const d = Math.hypot(a.x - b.x, a.y - b.y);
          if (d < linkReach) {
            ctx.globalAlpha = opacity * (0.08 + (1 - d / linkReach) * 0.42);
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
      }

      for (const n of nodes) {
        const pulse = 0.72 + Math.sin(t * 0.001 + n.phase) * 0.28;
        ctx.globalAlpha = opacity * pulse * 0.22;
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r * 2.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = opacity * pulse;
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    };

    const step = () => {
      for (const n of nodes) {
        n.x += n.vx * speed;
        n.y += n.vy * speed;
        if (n.x < 0 || n.x > width) n.vx *= -1;
        if (n.y < 0 || n.y > height) n.vy *= -1;
        if (interactive) {
          const d = Math.hypot(n.x - pointer.x, n.y - pointer.y);
          if (d < 200) {
            n.x -= (n.x - pointer.x) * 0.004;
            n.y -= (n.y - pointer.y) * 0.004;
          }
        }
      }
    };

    const loop = (t: number) => {
      raf = 0;
      step();
      draw(t);
      if (visible && !document.hidden) raf = requestAnimationFrame(loop);
    };

    const start = () => {
      if (still) {
        draw(0);
        return;
      }
      if (!raf && visible && !document.hidden) raf = requestAnimationFrame(loop);
    };

    const onPointer = (e: PointerEvent) => {
      const rect = host.getBoundingClientRect();
      pointer.x = e.clientX - rect.left;
      pointer.y = e.clientY - rect.top;
    };
    const onLeave = () => {
      pointer.x = -9999;
      pointer.y = -9999;
    };
    const onVisibility = () => start();

    fit();
    start();

    const resizer = new ResizeObserver(() => {
      fit();
      if (still) draw(0);
    });
    resizer.observe(host);
    const watcher = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      start();
    });
    watcher.observe(host);
    if (interactive) {
      window.addEventListener('pointermove', onPointer, { passive: true });
      window.addEventListener('blur', onLeave);
    }
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      cancelAnimationFrame(raf);
      resizer.disconnect();
      watcher.disconnect();
      window.removeEventListener('pointermove', onPointer);
      window.removeEventListener('blur', onLeave);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [tone, speed, size, strokeWidth, reach, density, opacity, interactive]);

  return (
    <div ref={hostRef} aria-hidden="true" className={cn('pointer-events-none absolute inset-0 overflow-hidden', className)}>
      <canvas ref={canvasRef} className="block h-full w-full" />
    </div>
  );
}

export default SignalField;
