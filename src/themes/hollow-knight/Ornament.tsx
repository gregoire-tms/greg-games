/** Un filet ornemental (dessin original) : deux traits qui s'effilent, des volutes et un losange. */
export function HollowKnightOrnament({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 320 28" aria-hidden className={`block h-7 w-72 max-w-full text-accent ${className}`} fill="none" stroke="currentColor">
      <defs>
        <linearGradient id="hk-fade-l" x1="0" x2="1">
          <stop offset="0" stopColor="currentColor" stopOpacity="0" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0.9" />
        </linearGradient>
        <linearGradient id="hk-fade-r" x1="1" x2="0">
          <stop offset="0" stopColor="currentColor" stopOpacity="0" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0.9" />
        </linearGradient>
      </defs>
      <path d="M8 14 H118" stroke="url(#hk-fade-l)" strokeWidth="1" />
      <path d="M202 14 H312" stroke="url(#hk-fade-r)" strokeWidth="1" />
      {/* Volutes */}
      <path d="M118 14 C126 14 128 6 135 6 C141 6 142 12 138 13.5 C135 14.5 132 12 134 10" strokeWidth="1.1" strokeLinecap="round" />
      <path d="M202 14 C194 14 192 6 185 6 C179 6 178 12 182 13.5 C185 14.5 188 12 186 10" strokeWidth="1.1" strokeLinecap="round" />
      <path d="M126 14 C133 14 136 21 142 21 C146 21 148 18 150 14" strokeWidth="0.9" strokeLinecap="round" opacity="0.7" />
      <path d="M194 14 C187 14 184 21 178 21 C174 21 172 18 170 14" strokeWidth="0.9" strokeLinecap="round" opacity="0.7" />
      {/* Losange central */}
      <path d="M160 3 L170 14 L160 25 L150 14 Z" strokeWidth="1.1" />
      <path d="M160 8.5 L165 14 L160 19.5 L155 14 Z" fill="currentColor" stroke="none" opacity="0.85" />
    </svg>
  );
}
