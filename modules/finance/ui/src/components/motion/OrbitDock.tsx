/*
 * OrbitDock: the floating navigation strip. Items near the pointer swell a
 * little wider and taller and drop a few pixels, on a spring, like a dock; the
 * current page is the polished metal chip. Keyboard focus gets the same lift.
 *
 * Jarvis CFO: modelled on ThreeUI's AnimatedTopDock, "sable" variant (MIT, Meng
 * To), with the settings Andreas picked (proximity 122, spring 0.10, damping
 * 0.50, width 11, height 12, drop 3.5). The controller is rewritten as a hook
 * for router links; colours and type come from index.css tokens. Touch screens,
 * narrow windows and reduced motion get a still dock.
 */
import { ReactNode, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface OrbitDockItem {
  id: string;
  label: string;
  /** Router path. */
  to?: string;
  /** Plain link instead (an in-page anchor such as "#faq"). */
  href?: string;
  icon?: LucideIcon;
}

export interface OrbitDockTuning {
  /** Pointer reach in px. */
  proximity: number;
  /** Spring stiffness per frame. */
  spring: number;
  /** Velocity kept per frame. */
  damping: number;
  /** Extra width at full lift, px. */
  widthGrowth: number;
  /** Extra height at full lift, px. */
  heightGrowth: number;
  /** Downward travel at full lift, px. */
  drop: number;
}

export const ORBIT_DOCK_TUNING: OrbitDockTuning = {
  proximity: 122,
  spring: 0.1,
  damping: 0.5,
  widthGrowth: 11,
  heightGrowth: 12,
  drop: 3.5,
};

interface Body {
  el: HTMLElement;
  baseW: number;
  baseH: number;
  value: number;
  velocity: number;
  target: number;
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** Drives the spring lift of every [data-orbit-item] inside the returned ref. */
function useOrbitSpring(tuning: OrbitDockTuning) {
  const navRef = useRef<HTMLElement>(null);
  const tuningRef = useRef(tuning);
  tuningRef.current = tuning;

  useEffect(() => {
    const nav = navRef.current;
    if (!nav) return;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
    let bodies: Body[] = [];
    let live = false;
    let moving = false;
    let raf = 0;
    let disposed = false;

    const enabled = () => !calm.matches && finePointer.matches && window.innerWidth > 640;

    const measure = () => {
      live = enabled();
      bodies = Array.from(nav.querySelectorAll<HTMLElement>('[data-orbit-item]')).map((el) => {
        el.style.width = '';
        el.style.height = '';
        el.style.transform = '';
        el.dataset.near = 'false';
        const r = el.getBoundingClientRect();
        return { el, baseW: r.width, baseH: r.height, value: 0, velocity: 0, target: 0 };
      });
      nav.dataset.state = live ? 'idle' : 'still';
    };

    const apply = () => {
      const t = tuningRef.current;
      for (const b of bodies) {
        const lift = clamp(b.value, 0, 1.08);
        const grow = Math.min(t.widthGrowth, b.baseW * 0.24);
        b.el.style.width = `${(b.baseW + grow * lift).toFixed(2)}px`;
        b.el.style.height = `${(b.baseH + t.heightGrowth * lift).toFixed(2)}px`;
        b.el.style.transform = `translateY(${(lift * t.drop).toFixed(2)}px)`;
      }
    };

    const frame = () => {
      raf = 0;
      if (!live || !moving) return;
      const t = tuningRef.current;
      let busy = false;
      for (const b of bodies) {
        b.velocity += (b.target - b.value) * t.spring;
        b.velocity *= t.damping;
        b.value += b.velocity;
        if (Math.abs(b.target - b.value) < 1e-3 && Math.abs(b.velocity) < 1e-3) {
          b.value = b.target;
          b.velocity = 0;
        } else {
          busy = true;
        }
      }
      apply();
      if (busy) raf = requestAnimationFrame(frame);
      else {
        moving = false;
        if (bodies.every((b) => b.target === 0)) nav.dataset.state = 'idle';
      }
    };

    const kick = () => {
      moving = true;
      if (!raf) raf = requestAnimationFrame(frame);
    };

    const aim = (clientX: number) => {
      if (!live) return;
      const reach = Math.max(1, tuningRef.current.proximity);
      for (const b of bodies) {
        const r = b.el.getBoundingClientRect();
        const x = clamp(1 - Math.abs(clientX - (r.left + r.width / 2)) / reach, 0, 1);
        b.target = x * x * (3 - 2 * x);
        b.el.dataset.near = b.target > 0.08 ? 'true' : 'false';
      }
      nav.dataset.state = 'active';
      kick();
    };

    const release = () => {
      for (const b of bodies) {
        b.target = 0;
        b.el.dataset.near = 'false';
      }
      kick();
    };

    const focusOn = (el: Element | null) => {
      if (!live || !el) return;
      const i = bodies.findIndex((b) => b.el === el);
      if (i < 0) return;
      bodies.forEach((b, k) => {
        b.target = k === i ? 1 : Math.abs(k - i) === 1 ? 0.24 : 0;
        b.el.dataset.near = b.target > 0.08 ? 'true' : 'false';
      });
      nav.dataset.state = 'focus';
      kick();
    };

    const onMove = (e: PointerEvent) => aim(e.clientX);
    const onFocusIn = (e: FocusEvent) => focusOn((e.target as Element | null)?.closest('[data-orbit-item]') ?? null);
    const onFocusOut = () =>
      requestAnimationFrame(() => {
        if (!nav.contains(document.activeElement)) release();
      });
    const remeasure = () => {
      if (!disposed) measure();
    };

    document.fonts?.ready.then(remeasure);
    const resizer = new ResizeObserver(remeasure);
    resizer.observe(nav.parentElement ?? nav);
    nav.addEventListener('pointermove', onMove);
    nav.addEventListener('pointerleave', release);
    nav.addEventListener('focusin', onFocusIn);
    nav.addEventListener('focusout', onFocusOut);
    nav.addEventListener('click', release);
    calm.addEventListener('change', remeasure);
    finePointer.addEventListener('change', remeasure);
    measure();

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      resizer.disconnect();
      nav.removeEventListener('pointermove', onMove);
      nav.removeEventListener('pointerleave', release);
      nav.removeEventListener('focusin', onFocusIn);
      nav.removeEventListener('focusout', onFocusOut);
      nav.removeEventListener('click', release);
      calm.removeEventListener('change', remeasure);
      finePointer.removeEventListener('change', remeasure);
    };
  }, []);

  return navRef;
}

export interface OrbitDockProps {
  items: OrbitDockItem[];
  activeId?: string;
  /** Optional leading chip (the logo), rendered as the first dock item. */
  lead?: ReactNode;
  leadTo?: string;
  leadLabel?: string;
  tuning?: Partial<OrbitDockTuning>;
  /** Show the small line icon in each item. */
  showIcons?: boolean;
  label?: string;
  className?: string;
}

export function OrbitDock({
  items,
  activeId,
  lead,
  leadTo = '/',
  leadLabel = 'Home',
  tuning,
  showIcons = true,
  label = 'Primary',
  className,
}: OrbitDockProps) {
  const navRef = useOrbitSpring({ ...ORBIT_DOCK_TUNING, ...tuning });

  return (
    <nav ref={navRef} aria-label={label} data-state="idle" className={cn('orbit-dock', className)}>
      {lead && (
        <Link to={leadTo} aria-label={leadLabel} data-orbit-item className="orbit-dock__item orbit-dock__lead">
          {lead}
        </Link>
      )}
      {items.map((item) => {
        const Icon = item.icon;
        const current = item.id === activeId;
        const body = (
          <>
            {showIcons && Icon && <Icon className="orbit-dock__icon" aria-hidden="true" strokeWidth={1.4} />}
            <span>{item.label}</span>
          </>
        );
        if (item.href) {
          return (
            <a key={item.id} href={item.href} data-orbit-item className="orbit-dock__item orbit-dock__link">
              {body}
            </a>
          );
        }
        return (
          <Link
            key={item.id}
            to={item.to ?? '/'}
            data-orbit-item
            aria-current={current ? 'page' : undefined}
            className="orbit-dock__item orbit-dock__link"
          >
            {body}
          </Link>
        );
      })}
    </nav>
  );
}

export default OrbitDock;
