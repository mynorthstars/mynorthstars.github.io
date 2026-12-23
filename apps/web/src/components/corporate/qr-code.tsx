import { encodeQr } from '@/lib/qr';

/**
 * Renders a QR code as inline SVG – no dependency, no network. Returns null
 * for text that does not fit (too long for version 10).
 */
export function QrCodeView({
  text,
  size = 160,
  label
}: {
  text: string;
  size?: number;
  label?: string;
}) {
  const qr = encodeQr(text);
  if (!qr) return null;
  const margin = 4;
  const dimension = qr.size + margin * 2;
  return (
    <svg
      viewBox={`0 0 ${dimension} ${dimension}`}
      width={size}
      height={size}
      role="img"
      aria-label={label || text}
      className="rounded-lg bg-white text-ocean-900"
    >
      <rect width={dimension} height={dimension} fill="#ffffff" />
      <g fill="currentColor">
        {qr.modules.map((row, y) =>
          row.map((dark, x) =>
            dark ? (
              <rect key={y * qr.size + x} x={x + margin} y={y + margin} width={1} height={1} />
            ) : null
          )
        )}
      </g>
    </svg>
  );
}
