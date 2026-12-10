import type { HTMLAttributes, ReactNode } from 'react';

export type CardVariant = 'default' | 'interactive' | 'primary' | 'expense';

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  variant?: CardVariant;
  children: ReactNode;
}

const VARIANT_CLASSES: Record<CardVariant, string> = {
  default:
    'bg-surface-container-lowest text-on-surface rounded-lg shadow-card border border-outline-variant/60',
  interactive:
    'bg-surface-container-lowest text-on-surface rounded-lg shadow-card border border-outline-variant/60 hover:border-primary/40 active:scale-[0.99] transition-transform duration-state-change ease-state-change',
  primary: 'bg-primary text-on-primary rounded-lg shadow-hero-primary',
  expense: 'bg-expense text-on-expense rounded-lg shadow-hero-expense',
};

export function Card({
  variant = 'default',
  className = '',
  children,
  ...rest
}: CardProps) {
  return (
    <div
      className={[VARIANT_CLASSES[variant], className].filter(Boolean).join(' ')}
      {...rest}
    >
      {children}
    </div>
  );
}
