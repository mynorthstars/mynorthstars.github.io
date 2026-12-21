'use client';

import { useEffect, useState } from 'react';

import { CreditCard } from 'lucide-react';

/**
 * Stripe Payment Link with a per-load booking reference, exactly like the
 * legacy inline script (`client_reference_id` for reconciliation in the
 * admin dashboard). The plain link is rendered first so hydration matches.
 */
export function BuyButton({
  link,
  label,
  className = ''
}: {
  link: string;
  label: string;
  className?: string;
}) {
  const [href, setHref] = useState(link);

  useEffect(() => {
    const ref =
      'NS-P-' +
      Date.now().toString(36).toUpperCase().slice(-6) +
      '-' +
      Math.floor(Math.random() * 90 + 10);
    setHref(link + '?client_reference_id=' + encodeURIComponent(ref));
  }, [link]);

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener"
      className={
        'inline-flex items-center gap-1.5 rounded-full bg-gold-400 px-4 py-2.5 font-display text-sm font-bold text-ocean-900 transition-colors hover:bg-gold-500 ' +
        className
      }
    >
      {label} <CreditCard className="h-4 w-4" aria-hidden="true" />
    </a>
  );
}
