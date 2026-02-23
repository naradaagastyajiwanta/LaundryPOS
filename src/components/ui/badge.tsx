'use client';

import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils/cn';

const badgeVariants = cva(
  'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2',
  {
    variants: {
      variant: {
        default: 'border-transparent bg-primary text-primary-foreground',
        secondary: 'border-transparent bg-secondary text-secondary-foreground',
        destructive: 'border-transparent bg-destructive text-destructive-foreground',
        outline: 'text-foreground',
        success: 'border-transparent bg-success text-success-foreground',
        warning: 'border-transparent bg-warning text-warning-foreground',
        info: 'border-transparent bg-info text-info-foreground',
        // Order status variants
        received: 'border-transparent bg-blue-100 text-blue-800',
        washing: 'border-transparent bg-cyan-100 text-cyan-800',
        drying: 'border-transparent bg-amber-100 text-amber-800',
        ironing: 'border-transparent bg-orange-100 text-orange-800',
        ready: 'border-transparent bg-green-100 text-green-800',
        delivered: 'border-transparent bg-purple-100 text-purple-800',
        completed: 'border-transparent bg-gray-100 text-gray-800',
        // Payment status variants
        unpaid: 'border-transparent bg-red-100 text-red-800',
        partial: 'border-transparent bg-yellow-100 text-yellow-800',
        paid: 'border-transparent bg-green-100 text-green-800',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <div className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge, badgeVariants };
