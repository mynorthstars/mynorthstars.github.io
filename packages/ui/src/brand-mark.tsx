import type { Brand } from '@northstars/branding';

export type BrandMarkTone = 'onDark' | 'onLight';
export type BrandMarkSize = 'sm' | 'md';

export interface BrandMarkProps {
  brand: Brand;
  /** Show the Arabic business descriptor under the name. */
  showDescriptor?: boolean;
  /** Show the brand tagline under the name. */
  showTagline?: boolean;
  /** Translated descriptor override (for callers inside the i18n provider). */
  descriptor?: string;
  /** Extra classes for the secondary (descriptor/tagline) line, e.g. responsive hiding. */
  secondaryClassName?: string;
  /** Translated tagline override. */
  tagline?: string;
  tone?: BrandMarkTone;
  size?: BrandMarkSize;
  className?: string;
}

/**
 * The identity block of a brand: logo + name (+ descriptor/tagline).
 * Purely presentational â€“ wrap it in a Link where it should navigate.
 */
export function BrandMark({
  brand,
  showDescriptor = false,
  showTagline = false,
  descriptor,
  secondaryClassName = '',
  tagline,
  tone = 'onDark',
  size = 'md',
  className = ''
}: BrandMarkProps) {
  const logoPx = size === 'md' ? 44 : 32;
  const logo = size === 'md' ? 'h-11 w-11' : 'h-8 w-8';
  const name = tone === 'onDark' ? 'text-white' : 'text-emerald-700';
  const detail = tone === 'onDark' ? 'text-sand-100/80' : 'text-ocean-500';
  const secondary = showDescriptor
    ? (descriptor ?? brand.descriptor)
    : showTagline
      ? (tagline ?? brand.tagline)
      : '';

  return (
    <span className={'inline-flex items-center gap-2.5 ' + className}>
      <img
        src={brand.logo || '/brand/logo.svg'}
        alt=""
        width={logoPx}
        height={logoPx}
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
          <span className={'block text-[11px] font-medium ' + detail + ' ' + secondaryClassName}>
            {secondary}
          </span>
        ) : null}
      </span>
    </span>
  );
}
