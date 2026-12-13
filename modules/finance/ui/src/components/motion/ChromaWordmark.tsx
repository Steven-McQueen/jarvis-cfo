/*
 * ChromaWordmark: the wordmark assembles itself. Each letter flies in from a
 * small offset, slightly enlarged and blurred, with its colour split into a warm
 * and a cool fringe, and settles crisp; the logo mark scales up just before.
 *
 * Jarvis CFO: modelled on the chromatic wordmark scene behind ThreeUI's
 * "threeui-intro" text animation (MIT, Meng To), which Andreas asked for before
 * sign-in. Same timing curve and face (--font-intro); our mark, our text, and
 * the fringe uses the --glint and --chart-3 tokens instead of RGB. Reduced
 * motion shows the settled wordmark at once.
 */
import { ReactNode, useEffect, useMemo, useRef } from 'react';
import { cn } from '@/lib/utils';

export interface ChromaWordmarkProps {
  text: string;
  /** Logo shown before the letters (inherits the text colour unless styled). */
  mark?: ReactNode;
  /** Seconds the assembly takes. */
  duration?: number;
  /** Seconds to wait before starting. */
  delay?: number;
  /** Called once the letters have settled. */
  onSettled?: () => void;
  className?: string;
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const span = (p: number, a: number, b: number) => clamp((p - a) / (b - a), 0, 1);
const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);
const smoothstep = (t: number) => t * t * (3 - 2 * t);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Small deterministic generator, so the letters fly in the same way every time. */
function scatter(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), s | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function ChromaWordmark({ text, mark, duration = 1.7, delay = 0.1, onSettled, className }: ChromaWordmarkProps) {
  const letterRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const markRef = useRef<HTMLSpanElement>(null);
  const hostRef = useRef<HTMLDivElement>(null);
  const settledRef = useRef(onSettled);
  settledRef.current = onSettled;

  const letters = useMemo(() => Array.from(text), [text]);
  const offsets = useMemo(() => {
    const rnd = scatter(7719);
    return letters.map(() => [rnd() * 2 - 1, rnd() * 2 - 1, rnd()] as const);
  }, [letters]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const styles = getComputedStyle(host);
    // A brief warm and cool fringe while the letters fly in; the settled mark is plain white.
    const warm = styles.getPropertyValue('--chart-3').trim() || '38 38% 68%';
    const cool = styles.getPropertyValue('--glint').trim() || '222 100% 86%';
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const paint = (p: number) => {
      const m = markRef.current;
      if (m) {
        m.style.opacity = String(smoothstep(span(p, 0.26, 0.5)));
        m.style.transform = `scale(${lerp(0.55, 1, easeOutCubic(span(p, 0.26, 0.56))).toFixed(3)})`;
      }
      letterRefs.current.forEach((el, i) => {
        if (!el) return;
        const [jx, jy, lag] = offsets[i];
        const a = easeOutCubic(clamp(span(p, 0.02, 0.5) * 1.5 - lag * 0.5, 0, 1));
        el.style.transform = `translate(${(jx * 62 * (1 - a)).toFixed(1)}px, ${(jy * 34 * (1 - a)).toFixed(1)}px) scale(${lerp(1.24, 1, a).toFixed(3)})`;
        el.style.opacity = String(Math.min(1, a * 1.6));
        const split = (1 - a) * 11;
        el.style.textShadow =
          split > 0.4
            ? `${(-split).toFixed(1)}px 0 hsl(${warm} / 0.85), ${split.toFixed(1)}px 0 hsl(${cool} / 0.8), 0 ${(split * 0.55).toFixed(1)}px hsl(0 0% 100% / 0.5)`
            : 'none';
        el.style.filter = split > 0.7 ? `blur(${(split * 0.3).toFixed(2)}px)` : 'none';
      });
    };

    if (still) {
      paint(1);
      settledRef.current?.();
      return;
    }

    let raf = 0;
    let done = false;
    const begin = performance.now() + delay * 1000;
    const total = duration * 1000;
    paint(0);
    const tick = (now: number) => {
      const p = clamp((now - begin) / total, 0, 1);
      paint(p);
      if (p >= 0.62 && !done) {
        done = true;
        settledRef.current?.();
      }
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [offsets, duration, delay]);

  return (
    <div ref={hostRef} className={cn('chroma-wordmark', className)} aria-label={text} role="img">
      {mark && (
        <span ref={markRef} className="chroma-wordmark__mark" aria-hidden="true">
          {mark}
        </span>
      )}
      <span aria-hidden="true" className="chroma-wordmark__letters">
        {letters.map((ch, i) => (
          <span
            key={`${ch}-${i}`}
            ref={(el) => {
              letterRefs.current[i] = el;
            }}
            className="chroma-wordmark__letter"
          >
            {ch === ' ' ? ' ' : ch}
          </span>
        ))}
      </span>
    </div>
  );
}

export default ChromaWordmark;
