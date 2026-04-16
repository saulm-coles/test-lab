/**
 * Placeholder Coles wordmark.
 *
 * Drop in the real brand asset at /public/coles-logo.svg and swap this
 * component for an <Image /> or inline SVG of the official mark when available.
 */
export default function ColesLogo({ height = 28 }: { height?: number }) {
  // Aspect ratio chosen to roughly match the real Coles wordmark (~1.7:1).
  const width = Math.round(height * 1.7);
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 170 100"
      width={width}
      height={height}
      role="img"
      aria-label="Coles"
    >
      <rect x="2" y="2" width="166" height="96" rx="18" fill="#E01A22" />
      <text
        x="50%"
        y="54%"
        dominantBaseline="middle"
        textAnchor="middle"
        fontFamily="-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif"
        fontWeight="800"
        fontSize="46"
        letterSpacing="-1.5"
        fill="#FFFFFF"
      >
        Coles
      </text>
    </svg>
  );
}
