type MascotMarkProps = {
  className?: string;
};

export function MascotMark({ className }: MascotMarkProps) {
  return (
    <svg viewBox="0 0 160 160" className={className} role="img" aria-label="Maskot Ngebisnisyuk!">
      <defs>
        <linearGradient id="mascot-bg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="1" stopColor="#e6e6ee" />
        </linearGradient>
        <radialGradient id="mascot-face" cx="0.36" cy="0.3" r="0.95">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.55" stopColor="#ededf3" />
          <stop offset="1" stopColor="#c4c4d0" />
        </radialGradient>
        <linearGradient id="mascot-shirt" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="1" stopColor="#c9c9d6" />
        </linearGradient>
        <linearGradient id="mascot-tie" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2b2b36" />
          <stop offset="0.5" stopColor="#0c0c12" />
          <stop offset="1" stopColor="#000000" />
        </linearGradient>
        <linearGradient id="mascot-suit" x1="0.1" y1="0" x2="0.9" y2="1">
          <stop offset="0" stopColor="#3e3e4a" />
          <stop offset="0.45" stopColor="#191921" />
          <stop offset="1" stopColor="#07070b" />
        </linearGradient>
        <linearGradient id="mascot-lapel" x1="0" y1="0" x2="0.6" y2="1">
          <stop offset="0" stopColor="#4c4c59" />
          <stop offset="0.6" stopColor="#23232d" />
          <stop offset="1" stopColor="#101018" />
        </linearGradient>
        <linearGradient id="mascot-sleeve" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#4a4a57" />
          <stop offset="0.5" stopColor="#1b1b24" />
          <stop offset="1" stopColor="#08080c" />
        </linearGradient>
        <linearGradient id="mascot-hair" x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0" stopColor="#4c4c58" />
          <stop offset="0.5" stopColor="#191921" />
          <stop offset="1" stopColor="#050508" />
        </linearGradient>
        <linearGradient id="mascot-hand" x1="0" y1="0" x2="0.4" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="1" stopColor="#d2d2dd" />
        </linearGradient>
        <filter id="mascot-soft" x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="3.2" />
        </filter>
        <filter id="mascot-soft2" x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="1.8" />
        </filter>
        <clipPath id="mascot-mark-clip">
          <rect width="160" height="160" rx="36" />
        </clipPath>
      </defs>

      <g clipPath="url(#mascot-mark-clip)">
        <rect width="160" height="160" fill="url(#mascot-bg)" />
        <ellipse
          cx="80"
          cy="156"
          rx="50"
          ry="9"
          fill="#0a0a10"
          opacity="0.2"
          filter="url(#mascot-soft)"
        />

        <path d="M70 74 h20 v34 h-20 z" fill="url(#mascot-face)" />
        <ellipse
          cx="80"
          cy="90"
          rx="15"
          ry="6"
          fill="#0a0a10"
          opacity="0.16"
          filter="url(#mascot-soft2)"
        />

        <path d="M67 88 L80 150 L93 88 L93 84 L67 84 Z" fill="url(#mascot-shirt)" />
        <path d="M75 90 h10 l3 15 -8 25 -8 -25 z" fill="url(#mascot-tie)" />
        <path d="M79 92 h2 l1 12 -2 18 -2 -18 z" fill="#ffffff" opacity="0.18" />

        <path
          d="M16 160 C16 116 42 94 66 88 L80 132 L94 88 C118 94 144 116 144 160 Z"
          fill="url(#mascot-suit)"
        />
        <path d="M66 88 L80 132 L74 140 L56 106 Z" fill="url(#mascot-lapel)" />
        <path d="M94 88 L80 132 L86 140 L104 106 Z" fill="url(#mascot-lapel)" />
        <path
          d="M66 88 L80 132 L94 88"
          fill="none"
          stroke="#ffffff"
          strokeOpacity="0.12"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <path
          d="M96 92 C120 100 140 120 142 158"
          fill="none"
          stroke="#ffffff"
          strokeOpacity="0.18"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <path
          d="M64 92 C40 100 20 120 18 158"
          fill="none"
          stroke="#000000"
          strokeOpacity="0.35"
          strokeWidth="2.5"
          strokeLinecap="round"
        />

        <ellipse
          cx="80"
          cy="142"
          rx="44"
          ry="8"
          fill="#0a0a10"
          opacity="0.26"
          filter="url(#mascot-soft)"
        />

        <g transform="rotate(-4 78 126)">
          <rect x="26" y="116" width="104" height="20" rx="10" fill="url(#mascot-sleeve)" />
          <rect x="32" y="117" width="90" height="4.5" rx="2.25" fill="#ffffff" opacity="0.14" />
        </g>
        <g transform="rotate(4 82 148)">
          <rect x="30" y="138" width="104" height="20" rx="10" fill="url(#mascot-sleeve)" />
          <rect x="36" y="139" width="90" height="4.5" rx="2.25" fill="#ffffff" opacity="0.12" />
        </g>

        <ellipse cx="121" cy="124" rx="11" ry="8.5" fill="url(#mascot-hand)" />
        <ellipse cx="40" cy="148" rx="11" ry="8.5" fill="url(#mascot-hand)" />
        <path
          d="M116 121 C119 124 120 127 119 130"
          fill="none"
          stroke="#0a0a10"
          strokeOpacity="0.4"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <path
          d="M45 145 C42 148 41 151 42 154"
          fill="none"
          stroke="#0a0a10"
          strokeOpacity="0.4"
          strokeWidth="1.5"
          strokeLinecap="round"
        />

        <ellipse cx="80" cy="54" rx="28" ry="30" fill="url(#mascot-face)" />
        <ellipse cx="52" cy="58" rx="5.5" ry="7.5" fill="url(#mascot-face)" />
        <ellipse cx="108" cy="58" rx="5.5" ry="7.5" fill="url(#mascot-face)" />
        <ellipse cx="52" cy="58" rx="2" ry="3.2" fill="#0a0a10" opacity="0.18" />
        <ellipse cx="108" cy="58" rx="2" ry="3.2" fill="#0a0a10" opacity="0.18" />
        <path
          d="M107 32 C114 40 116 50 112 60"
          fill="none"
          stroke="#ffffff"
          strokeOpacity="0.5"
          strokeWidth="2.5"
          strokeLinecap="round"
        />

        <path
          d="M52 62 C48 34 65 19 80 21 C97 19 112 34 108 62 C104 46 97 40 87 42 C83 32 72 30 64 38 C58 33 54 40 52 62 Z"
          fill="url(#mascot-hair)"
        />
        <path
          d="M62 42 C68 33 79 30 88 36"
          fill="none"
          stroke="#ffffff"
          strokeOpacity="0.35"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <ellipse
          cx="69"
          cy="32"
          rx="5.5"
          ry="3.2"
          fill="#ffffff"
          opacity="0.18"
          transform="rotate(-18 69 32)"
        />
      </g>

      <rect
        x="3"
        y="3"
        width="154"
        height="154"
        rx="33"
        fill="none"
        stroke="#0f0f14"
        strokeWidth="4"
      />
    </svg>
  );
}
