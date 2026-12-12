'use client';

import { Badge as MantineBadge, type BadgeProps } from '@mantine/core';
import { cn } from '@/lib/class-names';
import type { ReactNode } from 'react';

export type AppBadgeTone =
  'primary' | 'success' | 'info' | 'warning' | 'failed' | 'danger' | 'neutral';

export type AppBadgeVariant = 'soft' | 'filled' | 'outline';

export type AppBadgePadding = 'compact' | 'default' | 'comfortable';

export type AppBadgeProps = Omit<
  BadgeProps,
  'children' | 'color' | 'variant'
> & {
  children: ReactNode;
  padding?: AppBadgePadding;
  tone?: AppBadgeTone;
  variant?: AppBadgeVariant;
};

const variantMap: Record<AppBadgeVariant, BadgeProps['variant']> = {
  filled: 'filled',
  outline: 'outline',
  soft: 'light',
};

const paddingClassNames: Record<AppBadgePadding, string> = {
  compact: '!px-2',
  default: '!px-2.5',
  comfortable: '!px-3.5',
};

const toneClassNames = {
  primary: {
    filled: 'bg-primary text-primary-contrast',
    outline: 'border-primary text-primary-ink',
    soft: 'bg-primary-soft text-primary-ink',
  },
  neutral: {
    filled: 'bg-secondary text-secondary-contrast',
    outline: 'border-border text-secondary',
    soft: 'bg-secondary-soft text-secondary',
  },
  success: {
    filled: 'bg-success text-success-contrast',
    outline: 'border-success text-success-active',
    soft: 'bg-success-soft text-success-active',
  },
  info: {
    filled: 'bg-info text-info-contrast',
    outline: 'border-info text-info-active',
    soft: 'bg-info-soft text-info-active',
  },
  warning: {
    filled: 'bg-warning text-warning-contrast',
    outline: 'border-warning text-warning-active',
    soft: 'bg-warning-soft text-warning-active',
  },
  danger: {
    filled: 'bg-danger text-danger-contrast',
    outline: 'border-danger text-danger-active',
    soft: 'bg-danger-soft text-danger-active',
  },
  failed: {
    filled: 'bg-failed text-failed-contrast',
    outline: 'border-failed text-failed-active',
    soft: 'bg-failed-soft text-failed-active',
  },
} satisfies Record<AppBadgeTone, Record<AppBadgeVariant, string>>;

export const Badge = ({
  children,
  className,
  size = 'lg',
  tone = 'primary',
  variant = 'soft',
  padding = 'default',
  ...props
}: AppBadgeProps) => (
  <MantineBadge
    className={cn(
      size === 'lg' || size === 'xl' ? 'text-label' : 'text-caption-strong',
      'inline-flex max-w-full shrink-0 align-middle normal-case',
      paddingClassNames[padding],
      toneClassNames[tone][variant],
      className
    )}
    variant={variantMap[variant]}
    size={size}
    {...props}
  >
    {children}
  </MantineBadge>
);
