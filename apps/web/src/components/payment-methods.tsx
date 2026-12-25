export interface PaymentMethod {
  src: string;
  label: string;
}

/** Accepted payment methods – logos live under /brand/payments. */
export const PAYMENT_METHODS: readonly PaymentMethod[] = [
  { src: '/brand/payments/visa.svg', label: 'Visa' },
  { src: '/brand/payments/mastercard.svg', label: 'Mastercard' },
  { src: '/brand/payments/amex.svg', label: 'American Express' },
  { src: '/brand/payments/jcb.svg', label: 'JCB' },
  { src: '/brand/payments/unionpay.svg', label: 'UnionPay' },
  { src: '/brand/payments/discover.svg', label: 'Discover' },
  { src: '/brand/payments/diners.svg', label: 'Diners Club' },
  { src: '/brand/payments/applepay.svg', label: 'Apple Pay' },
  { src: '/brand/payments/googlepay.svg', label: 'Google Pay' },
  { src: '/brand/payments/paypal.svg', label: 'PayPal' },
  { src: '/brand/payments/grabpay.svg', label: 'GrabPay' },
  { src: '/brand/payments/alipay.svg', label: 'Alipay' },
  { src: '/brand/payments/fpx.svg', label: 'FPX' }
];

interface PaymentMethodsProps {
  /** `sm` for inline rows (review step, footers), `md` for the wizard hero. */
  size?: 'sm' | 'md';
  /** Alignment wrapper classes, e.g. `justify-start`. */
  className?: string;
  /** Accessible label for the list. */
  label?: string;
}

/** Row of payment-method logos (card networks + wallets + FPX). */
export function PaymentMethods({
  size = 'md',
  className = '',
  label = 'Payment methods'
}: PaymentMethodsProps) {
  const box = size === 'sm' ? 'h-8 w-12 p-1' : 'h-10 w-16 p-1.5';
  return (
    <ul
      aria-label={label}
      className={'flex list-none flex-wrap items-center justify-center gap-2 ' + className}
    >
      {PAYMENT_METHODS.map((method) => (
        <li
          key={method.src}
          className={
            'flex shrink-0 items-center justify-center rounded-lg border border-line-soft bg-white shadow-sm ' +
            box
          }
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- static export, unoptimised brand asset */}
          <img
            src={method.src}
            alt={method.label}
            loading="lazy"
            className="h-full w-full object-contain"
          />
        </li>
      ))}
    </ul>
  );
}
