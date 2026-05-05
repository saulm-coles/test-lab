export default function ColesLogo({ height = 24 }: { height?: number }) {
  const width = Math.round(height * (78 / 24));
  return (
    <img
      src="/images/coles-logo.svg"
      alt="Coles"
      width={width}
      height={height}
    />
  );
}
