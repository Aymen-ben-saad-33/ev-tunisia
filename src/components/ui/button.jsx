import * as React from 'react';
import { cva } from 'class-variance-authority';
import { Slot } from 'radix-ui';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'inline-flex shrink-0 items-center justify-center gap-2 rounded-lg border border-transparent text-center whitespace-nowrap select-none outline-none transition-[background-color,border-color,color,box-shadow,transform] duration-[var(--duration-fast)] ease-[var(--ease-out)] focus-visible:outline-[3px] focus-visible:outline-[var(--color-focus-ring)] focus-visible:outline-offset-2 active:not-disabled:scale-[var(--press-scale)] disabled:pointer-events-none disabled:opacity-[0.48]',
  {
    variants: {
      variant: {
        default:
          'border-[var(--ev-green)] bg-primary text-primary-foreground shadow-[0_1px_2px_rgb(16_20_18_/_8%)] hover:border-[var(--ev-green-hover)] hover:bg-[var(--ev-green-hover)] active:border-[var(--ev-green-active)] active:bg-[var(--ev-green-active)]',
        secondary:
          'border-transparent bg-card text-foreground shadow-[var(--shadow-border)] hover:bg-secondary hover:shadow-[var(--shadow-border-hover)]',
        outline:
          'border-border bg-card text-foreground hover:bg-secondary',
        ghost:
          'border-transparent bg-transparent text-[var(--brand-accent)] hover:bg-accent',
        destructive:
          'border-[color-mix(in_srgb,var(--ev-status-fault)_25%,transparent)] bg-[color-mix(in_srgb,var(--ev-status-fault)_10%,transparent)] text-destructive hover:bg-[color-mix(in_srgb,var(--ev-status-fault)_16%,transparent)]',
        link: 'text-[var(--color-link)] underline-offset-4 hover:underline',
      },
      size: {
        default: 'min-h-12 px-5',
        sm: 'min-h-11 px-4',
        tertiary: 'min-h-12 px-3',
        icon: 'size-11 min-w-11 min-h-11 rounded-full bg-secondary text-foreground hover:bg-[var(--ev-border)] p-0',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
);

const Button = React.forwardRef(function Button(
  { className, variant = 'default', size = 'default', asChild = false, ...props },
  ref
) {
  const Comp = asChild ? Slot.Root : 'button';
  return (
    <Comp
      ref={ref}
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  );
});

export { Button, buttonVariants };
