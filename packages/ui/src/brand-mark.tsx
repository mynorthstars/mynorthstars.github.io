import type { Brand } from '@northstars/branding';

export type BrandMarkTone = 'onDark' | 'onLight';
export type BrandMarkSize = 'sm' | 'md';

export interface BrandMarkProps {
  brand: Brand;
  /** Show the Arabic business descriptor under the name. */
  showDescriptor?: boolean;
  /** Show the brand tagline under the name. */
  showTagline?: boolean;
  tone?: BrandMarkTone;
  size?: BrandMarkSize;
  className?: string;
}

/**
 * The identity block of a brand: logo + name (+ descriptor/tagline).
 * Purely presentational – wrap it in a Link where it should navigate.
 */
export function BrandMark({
  brand,
  showDescriptor = false,
  showTagline = false,
  tone = 'onDark',
  size = 'md',
  className = ''
}: BrandMarkProps) {
  const logo = size === 'md' ? 'h-11 w-11' : 'h-8 w-8';
  const name = tone === 'onDark' ? 'text-white' : 'text-emerald-700';
  const detail = tone === 'onDark' ? 'text-sand-100/60' : 'text-ocean-500';
  const secondary = showDescriptor ? brand.descriptor : showTagline ? brand.tagline : '';

  return (
    <span className={'inline-flex items-center gap-2.5 ' + className}>
      <img
        src="/brand/logo.svg"
        alt=""
        width={44}
        height={44}
        className={logo + ' object-contain'}
      />
      <span className="leading-tight">
        <span
          className={
            'block font-display font-extrabold ' +
            (size === 'md' ? 'text-lg ' : 'text-base ') +
            name
          }
        >
          {brand.name}
        </span>
        {secondary ? (
          <span className={'block text-[11px] font-medium ' + detail}>{secondary}</span>
        ) : null}
      </span>
    </span>
  );
}
