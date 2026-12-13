/*
 * MetalButton: the call-to-action buttons. Two finishes:
 *  - "solid": polished white metal with dark ink, for the one main action.
 *  - "ghost": frosted dark glass with a brushed edge, for the action next to it.
 * A narrow band of light crosses either one on hover.
 *
 * Jarvis CFO: tweaked from the buttons of the free MotionSites "Vesper"
 * (agent-wave) template. Built on our Button slot pattern; every colour is an
 * index.css token (see the .metal-button rules in motion.css).
 */
import { forwardRef, ButtonHTMLAttributes } from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cn } from '@/lib/utils';
import '@/styles/motion.css';

export interface MetalButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  finish?: 'solid' | 'ghost';
  size?: 'md' | 'lg';
  /** Render the child element (a Link, say) with the button's look. */
  asChild?: boolean;
}

export const MetalButton = forwardRef<HTMLButtonElement, MetalButtonProps>(
  ({ finish = 'ghost', size = 'md', asChild = false, className, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button';
    return (
      <Comp
        ref={ref}
        className={cn('metal-button metal-shine', `metal-button--${finish}`, `metal-button--${size}`, className)}
        {...props}
      />
    );
  },
);
MetalButton.displayName = 'MetalButton';

export default MetalButton;
