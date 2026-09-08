'use client';
import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';
const buttonVariants = cva('btn', {
  variants: {
    variant: {
      default: 'btn-primary',
      outline: 'btn-outline',
      ghost: 'btn-ghost',
      secondary: 'btn-secondary',
      destructive: 'btn-destructive',
    },
    size: { default: '', sm: 'btn-sm', icon: 'btn-icon' },
  },
  defaultVariants: { variant: 'default', size: 'default' },
});
export function Button({
  className,
  variant,
  size,
  asChild = false,
  onPointerMove,
  onPointerLeave,
  ...props
}: React.ComponentProps<'button'> & VariantProps<typeof buttonVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot : 'button';
  return (
    <Comp
      className={cn(buttonVariants({ variant, size, className }))}
      onPointerMove={(event: React.PointerEvent<HTMLButtonElement>) => {
        onPointerMove?.(event);
        if (
          event.pointerType !== 'mouse' ||
          window.matchMedia('(prefers-reduced-motion: reduce)').matches
        )
          return;
        const rect = event.currentTarget.getBoundingClientRect();
        event.currentTarget.style.setProperty('--mouse-x', `${event.clientX - rect.left}px`);
        event.currentTarget.style.setProperty('--mouse-y', `${event.clientY - rect.top}px`);
        event.currentTarget.style.setProperty(
          '--magnet-x',
          `${((event.clientX - rect.left) / rect.width - 0.5) * 5}px`,
        );
        event.currentTarget.style.setProperty(
          '--magnet-y',
          `${((event.clientY - rect.top) / rect.height - 0.5) * 5}px`,
        );
      }}
      onPointerLeave={(event: React.PointerEvent<HTMLButtonElement>) => {
        onPointerLeave?.(event);
        event.currentTarget.style.setProperty('--magnet-x', '0px');
        event.currentTarget.style.setProperty('--magnet-y', '0px');
      }}
      {...props}
    />
  );
}
