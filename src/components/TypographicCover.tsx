import type { CoverMotif, CoverPalette } from '../types/book';

interface TypographicCoverProps {
  title: string;
  author: string;
  palette?: CoverPalette;
}

const DEFAULT_PALETTE: CoverPalette = {
  bg: '#24292E',
  text: '#F5F4F0',
  accent: '#94A3B8',
  motif: 'frame',
};

function CoverMotifGraphic({ motif, color }: { motif: CoverMotif; color: string }) {
  switch (motif) {
    case 'orbit':
      return (
        <svg viewBox="0 0 120 120" className="w-24 h-24 opacity-45" aria-hidden="true">
          <circle cx="60" cy="60" r="42" fill="none" stroke={color} strokeWidth="0.9" />
          <ellipse
            cx="60"
            cy="60"
            rx="48"
            ry="20"
            transform="rotate(-28 60 60)"
            fill="none"
            stroke={color}
            strokeWidth="0.9"
          />
          <circle cx="94" cy="42" r="3" fill={color} />
        </svg>
      );
    case 'arch':
      return (
        <svg viewBox="0 0 120 120" className="w-24 h-24 opacity-45" aria-hidden="true">
          <path
            d="M28 106V54a32 32 0 0 1 64 0v52"
            fill="none"
            stroke={color}
            strokeWidth="1"
          />
          <path
            d="M42 106V58a18 18 0 0 1 36 0v48"
            fill="none"
            stroke={color}
            strokeWidth="0.8"
          />
          <line x1="18" y1="106" x2="102" y2="106" stroke={color} strokeWidth="1" />
        </svg>
      );
    case 'horizon':
      return (
        <svg viewBox="0 0 120 90" className="w-24 h-20 opacity-50" aria-hidden="true">
          <path
            d="M4 58 Q 36 30, 62 50 T 116 42"
            fill="none"
            stroke={color}
            strokeWidth="1.2"
          />
          <path
            d="M4 70 Q 40 46, 70 64 T 116 56"
            fill="none"
            stroke={color}
            strokeWidth="0.9"
          />
          <circle cx="84" cy="24" r="9" fill="none" stroke={color} strokeWidth="1" />
        </svg>
      );
    case 'grid':
      return (
        <svg viewBox="0 0 120 100" className="w-24 h-20 opacity-35" aria-hidden="true">
          <rect x="20" y="14" width="80" height="72" fill="none" stroke={color} strokeWidth="0.9" />
          <line x1="20" y1="38" x2="100" y2="38" stroke={color} strokeWidth="0.7" />
          <line x1="20" y1="62" x2="100" y2="62" stroke={color} strokeWidth="0.7" />
          <line x1="47" y1="14" x2="47" y2="86" stroke={color} strokeWidth="0.7" />
          <line x1="73" y1="14" x2="73" y2="86" stroke={color} strokeWidth="0.7" />
        </svg>
      );
    case 'botanical':
      return (
        <svg viewBox="0 0 120 120" className="w-24 h-24 opacity-45" aria-hidden="true">
          <path d="M60 106 Q 58 60, 60 18" fill="none" stroke={color} strokeWidth="1" />
          <path d="M60 80 Q 38 72, 30 56 Q 48 58, 60 72" fill="none" stroke={color} strokeWidth="0.9" />
          <path d="M60 66 Q 82 58, 90 42 Q 72 44, 60 58" fill="none" stroke={color} strokeWidth="0.9" />
          <path d="M60 48 Q 42 40, 38 26 Q 52 28, 60 40" fill="none" stroke={color} strokeWidth="0.9" />
        </svg>
      );
    case 'frame':
    default:
      return (
        <svg viewBox="0 0 120 100" className="w-24 h-20 opacity-40" aria-hidden="true">
          <rect x="24" y="16" width="72" height="68" fill="none" stroke={color} strokeWidth="0.9" />
          <rect x="34" y="26" width="52" height="48" fill="none" stroke={color} strokeWidth="0.7" />
          <circle cx="60" cy="50" r="6" fill="none" stroke={color} strokeWidth="0.9" />
        </svg>
      );
  }
}

export function TypographicCover({ title, author, palette }: TypographicCoverProps) {
  const { bg, text, accent, motif = 'frame' } = palette ?? DEFAULT_PALETTE;

  return (
    <div
      className="relative flex h-full w-full flex-col justify-between p-4 sm:p-5 select-none overflow-hidden"
      style={{ backgroundColor: bg, color: text }}
    >
      {/* Subtle inner editorial border */}
      <div
        className="pointer-events-none absolute inset-2.5 border opacity-20"
        style={{ borderColor: accent }}
        aria-hidden="true"
      />

      {/* Subtle left spine crease */}
      <div
        className="pointer-events-none absolute inset-y-0 left-0 w-3 bg-gradient-to-r from-black/18 via-white/8 to-transparent"
        aria-hidden="true"
      />

      <div className="relative z-10 flex flex-col gap-1.5 pt-1 pr-6">
        <p
          className="text-[11px] font-medium tracking-[0.02em] leading-snug opacity-80 line-clamp-2"
          style={{ color: text }}
        >
          {author}
        </p>
        <h3
          className={`font-serif font-medium tracking-[-0.01em] ${
            title.length > 48
              ? 'text-[13.5px] sm:text-[14px] leading-[1.2] line-clamp-5'
              : title.length > 30
                ? 'text-[15px] sm:text-[16px] leading-[1.18] line-clamp-4'
                : 'text-[17px] sm:text-[18px] leading-[1.16] line-clamp-4'
          }`}
          style={{ color: text, textWrap: 'balance' }}
        >
          {title}
        </h3>
      </div>

      <div className="relative z-10 flex items-end justify-end pb-1">
        <CoverMotifGraphic motif={motif} color={accent} />
      </div>
    </div>
  );
}
