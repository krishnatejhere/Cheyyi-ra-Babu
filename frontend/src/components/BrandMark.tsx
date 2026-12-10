interface BrandMarkProps {
  size?: 'sm' | 'md' | 'lg';
}

const SIZE_CLASSES = {
  sm: 'h-8 w-8 rounded-xl',
  md: 'h-10 w-10 rounded-xl',
  lg: 'h-12 w-12 rounded-2xl',
} as const;

export function BrandMark({ size = 'md' }: BrandMarkProps) {
  return (
    <div
      className={`${SIZE_CLASSES[size]} relative flex shrink-0 items-center justify-center border border-emerald-500/30 bg-emerald-500/10 shadow-[0_0_24px_-6px_rgba(16,185,129,0.45)]`}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        className="h-5 w-5 text-emerald-400"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M9 11l3 3L22 4" />
        <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
      </svg>
      <span className="absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full border-2 border-[#09090B] bg-amber-500" />
    </div>
  );
}
