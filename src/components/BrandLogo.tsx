import { useId } from 'react';

interface BrandLogoProps {
  variant?: 'horizontal' | 'stacked' | 'mark';
  theme?: 'dark' | 'light';
  className?: string;
}

export function BrandLogo({
  variant = 'horizontal',
  theme = 'dark',
  className = '',
}: BrandLogoProps) {
  const isDark = theme === 'dark';
  const uid = useId().replace(/:/g, '');
  const bgId = `${uid}-bg`;
  const goldId = `${uid}-gold`;
  const goldSoftId = `${uid}-gold-soft`;
  const pearlId = `${uid}-pearl`;

  const emblem = (
    <svg
      viewBox="0 0 80 80"
      fill="none"
      aria-hidden="true"
      className={
        variant === 'stacked'
          ? 'h-16 w-16 shrink-0 drop-shadow-[0_6px_14px_rgba(200,150,62,0.25)]'
          : 'h-9 w-9 sm:h-11 sm:w-11 shrink-0 drop-shadow-[0_2px_8px_rgba(0,0,0,0.35)]'
      }
    >
      <defs>
        <radialGradient
          id={bgId}
          cx="0"
          cy="0"
          r="1"
          gradientUnits="userSpaceOnUse"
          gradientTransform="translate(28 20) rotate(52) scale(68)"
        >
          <stop offset="0%" stopColor="#262A34" />
          <stop offset="55%" stopColor="#14161C" />
          <stop offset="100%" stopColor="#0B0D10" />
        </radialGradient>

        <linearGradient id={goldId} x1="10" y1="8" x2="70" y2="72" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FCE8B2" />
          <stop offset="45%" stopColor="#D6A44B" />
          <stop offset="100%" stopColor="#9E6E20" />
        </linearGradient>

        <linearGradient id={goldSoftId} x1="12" y1="12" x2="68" y2="68" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F5DC9B" stopOpacity="0.85" />
          <stop offset="50%" stopColor="#C8963E" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#E4B65E" stopOpacity="0.85" />
        </linearGradient>

        <linearGradient id={pearlId} x1="36" y1="22" x2="60" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="65%" stopColor="#F7EFE0" />
          <stop offset="100%" stopColor="#EAD6AE" />
        </linearGradient>
      </defs>

      {/* Medallion Surface & Subtle Rim */}
      <rect width="80" height="80" rx="18" fill={`url(#${bgId})`} />
      <rect
        x="1"
        y="1"
        width="78"
        height="78"
        rx="17"
        stroke={`url(#${goldId})`}
        strokeOpacity="0.28"
        strokeWidth="1.2"
      />

      {/* Double-Chamfered Heraldic Octagon */}
      <path
        d="M24 7 H56 L73 24 V56 L56 73 H24 L7 56 V24 Z"
        stroke={`url(#${goldId})`}
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      <path
        d="M26 11.5 H54 L68.5 26 V54 L54 68.5 H26 L11.5 54 V26 Z"
        stroke={`url(#${goldSoftId})`}
        strokeWidth="0.75"
        strokeLinejoin="round"
      />

      {/* Crown & Cardinal Diamond Ornaments */}
      <path d="M40 8.5 L42.4 11.5 L40 14.5 L37.6 11.5 Z" fill={`url(#${goldId})`} />
      <path d="M40 66.2 L41.8 68.5 L40 70.8 L38.2 68.5 Z" fill={`url(#${goldId})`} />
      <circle cx="11.5" cy="40" r="1.2" fill={`url(#${goldId})`} fillOpacity="0.8" />
      <circle cx="68.5" cy="40" r="1.2" fill={`url(#${goldId})`} fillOpacity="0.8" />

      {/* Sculpted Didone Serif Monogram: B (Champagne Gold) + A (Ivory Pearl) */}
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M18.5 23.2 H32.2 C37.8 23.2 40.8 26.0 40.8 30.3 C40.8 34.0 38.5 36.8 34.8 38.0 C39.5 39.1 42.4 42.4 42.4 47.2 C42.4 53.0 38.2 56.8 31.8 56.8 H18.5 V55.2 C20.4 55.0 21.2 54.1 21.2 52.0 V28.0 C21.2 25.9 20.4 25.0 18.5 24.8 Z M25.6 25.4 V37.2 H30.8 C34.5 37.2 36.2 34.8 36.2 31.1 C36.2 27.4 34.2 25.4 30.6 25.4 Z M25.6 39.4 V54.6 H31.4 C35.5 54.6 37.6 51.8 37.6 47.0 C37.6 42.2 35.2 39.4 31.0 39.4 Z"
        fill={`url(#${goldId})`}
      />

      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M49.6 22.6 H50.8 L60.2 52.8 C60.7 54.4 61.5 55.1 63.0 55.3 V56.8 H53.2 V55.3 C55.0 55.1 55.5 54.3 55.0 52.7 L53.2 46.8 H43.4 L41.5 52.7 C41.0 54.3 41.6 55.1 43.4 55.3 V56.8 H35.8 V55.3 C37.4 55.1 38.2 54.3 38.8 52.6 Z M48.4 29.8 L44.2 44.4 H52.5 Z"
        fill={`url(#${pearlId})`}
        stroke="#13151A"
        strokeWidth="1.8"
        strokeLinejoin="round"
        paintOrder="stroke fill"
      />
    </svg>
  );

  if (variant === 'mark') {
    return <span className={`inline-flex items-center ${className}`}>{emblem}</span>;
  }

  const wordmarkSubtitle = (compact: boolean) => (
    <div className="mt-1 flex items-center justify-center gap-1.5">
      <span
        className={`${
          compact ? 'hidden sm:inline-block w-3' : 'inline-block w-4'
        } h-px bg-gradient-to-r from-transparent to-[#C8963E]/85`}
      />
      <span
        className={`${compact ? 'hidden sm:inline-block' : 'inline-block'} h-1 w-1 rotate-45 bg-[#E4B65E]`}
      />
      <span
        className={`text-[9px] font-bold uppercase ${
          compact ? 'sm:text-[10px] tracking-[0.3em] sm:tracking-[0.38em]' : 'text-[10.5px] tracking-[0.4em]'
        } ${isDark ? 'text-[#E4B65E]' : 'text-[#9A6E24]'}`}
      >
        STORE
      </span>
      <span
        className={`${compact ? 'hidden sm:inline-block' : 'inline-block'} h-1 w-1 rotate-45 bg-[#E4B65E]`}
      />
      <span
        className={`${
          compact ? 'hidden sm:inline-block w-3' : 'inline-block w-4'
        } h-px bg-gradient-to-l from-transparent to-[#C8963E]/85`}
      />
    </div>
  );

  if (variant === 'stacked') {
    return (
      <div className={`inline-flex flex-col items-center text-center gap-2.5 ${className}`}>
        {emblem}
        <div>
          <p
            className={`font-editorial text-2xl font-semibold tracking-[0.16em] ${
              isDark ? 'text-white' : 'text-[#111827]'
            }`}
          >
            BĂNG ANH
          </p>
          {wordmarkSubtitle(false)}
        </div>
      </div>
    );
  }

  return (
    <div className={`inline-flex items-center gap-2 sm:gap-3 ${className}`}>
      {emblem}
      <div className="leading-none">
        <span
          className={`font-editorial block text-[15px] sm:text-[19px] font-semibold tracking-[0.12em] sm:tracking-[0.16em] ${
            isDark ? 'text-white' : 'text-[#111827]'
          }`}
        >
          BĂNG ANH
        </span>
        {wordmarkSubtitle(true)}
      </div>
    </div>
  );
}
