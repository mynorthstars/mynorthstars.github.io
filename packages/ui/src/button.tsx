import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from 'react';
import { twMerge } from 'tailwind-merge';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost';
export type ButtonSize = 'sm' | 'md';

const BASE =
  'inline-flex items-center justify-center gap-2 rounded-full font-display font-bold transition-colors ' +
  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-400';

const VARIANTS: Record<ButtonVariant, string> = {
  primary: 'bg-gold-400 text-ocean-900 hover:bg-gold-500 shadow-gold',
  secondary: 'border border-emerald-200 bg-white text-emerald-700 hover:border-emerald-400',
  ghost: 'text-sand-100 hover:bg-white/10'
};

const SIZES: Record<ButtonSize, string> = {
  sm: 'px-4 py-2 text-sm',
  md: 'px-6 py-2.5 text-sm'
};

function classes(variant: ButtonVariant, size: ButtonSize, className: string): string {
  // twMerge resolves conflicts so callers can override base utilities
  // (e.g. className="hidden md:inline-flex" actually hides the button).
  return twMerge(BASE, VARIANTS[variant], SIZES[size], className);
}

interface CommonProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
  children: ReactNode;
}

export function Button({
  variant = 'primary',
  size = 'md',
  className = '',
  children,
  ...props
}: CommonProps & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type="button" className={classes(variant, size, className)} {...props}>
      {children}
    </button>
  );
}

export function ButtonLink({
  variant = 'primary',
  size = 'md',
  className = '',
  children,
  ...props
}: CommonProps & AnchorHTMLAttributes<HTMLAnchorElement>) {
  return (
    <a className={classes(variant, size, className)} {...props}>
      {children}
    </a>
  );
}
