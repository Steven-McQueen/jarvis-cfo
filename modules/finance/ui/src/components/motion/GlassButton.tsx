/*
 * GlassButton: the call-to-action buttons. Two finishes:
 *  - "ember": a warm gradient bar with dark ink, for the one main action.
 *  - "glass": a dark smoked-glass pill whose edge warms and a light sheen
 *    sweeps across on hover, for everything next to it.
 *
 * Jarvis CFO: inspired by ThreeUI's RectangleButtons ("dark-pill" and the
 * thermal variant; MIT, Meng To). Rewritten on our Button slot pattern with
 * colours from index.css tokens (see the .glass-button rules in motion.css).
 */
import { forwardRef, ButtonHTMLAttributes } from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cn } from '@/lib/utils';
import '@/styles/motion.css';

export interface GlassButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  finish?: 'ember' | 'glass';
  size?: 'md' | 'lg';
  /** Render the child element (a Link, say) with the button's look. */
  asChild?: boolean;
}

export const GlassButton = forwardRef<HTMLButtonElement, GlassButtonProps>(
  ({ finish = 'glass', size = 'md', asChild = false, className, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button';
    return (
      <Comp
        ref={ref}
        className={cn('glass-button', `glass-button--${finish}`, `glass-button--${size}`, className)}
        {...props}
      />
    );
  },
);
GlassButton.displayName = 'GlassButton';

export default GlassButton;
