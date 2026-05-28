export default function ProductAreaBadge({ area }: { area: string }) {
  return (
    <span className="inline-flex text-[11px] font-semibold px-2 py-0.5 rounded-full bg-coles-surface text-coles-dark-2 border border-coles-stroke">
      {area}
    </span>
  );
}
