type MascotMarkProps = {
  className?: string;
};

export function MascotMark({ className }: MascotMarkProps) {
  return (
    <svg
      viewBox="0 0 120 120"
      className={className}
      role="img"
      aria-label="Maskot Ngebisnisyuk!"
    >
      <defs>
        <clipPath id="mascot-badge-clip">
          <circle cx="60" cy="60" r="57" />
        </clipPath>
      </defs>

      <circle cx="60" cy="60" r="57" fill="#ffffff" />

      <g clipPath="url(#mascot-badge-clip)">
        <path d="M24 122 C24 92 40 76 60 76 C80 76 96 92 96 122 Z" fill="#0f0f14" />

        <rect
          x="53"
          y="59"
          width="14"
          height="18"
          rx="4"
          fill="#ffffff"
          stroke="#0f0f14"
          strokeWidth="2"
        />

        <circle cx="37.5" cy="50" r="4.6" fill="#ffffff" stroke="#0f0f14" strokeWidth="2" />
        <circle cx="82.5" cy="50" r="4.6" fill="#ffffff" stroke="#0f0f14" strokeWidth="2" />

        <ellipse cx="60" cy="47" rx="21" ry="23" fill="#ffffff" stroke="#0f0f14" strokeWidth="2.4" />

        <path d="M50 80 L60 101 L70 80 L70 78 L50 78 Z" fill="#ffffff" />
        <path
          d="M52 79 L58 85 L54 91"
          fill="none"
          stroke="#0f0f14"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path
          d="M68 79 L62 85 L66 91"
          fill="none"
          stroke="#0f0f14"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path d="M56.5 82 L63.5 82 L65 92 L60 101 L55 92 Z" fill="#0f0f14" />

        <g stroke="#ffffff" strokeWidth="1.6">
          <rect
            x="28"
            y="97"
            width="56"
            height="12"
            rx="6"
            fill="#0f0f14"
            transform="rotate(-6 60 103)"
          />
          <rect
            x="36"
            y="106"
            width="56"
            height="12"
            rx="6"
            fill="#0f0f14"
            transform="rotate(6 60 112)"
          />
        </g>
        <circle cx="82" cy="101" r="4.4" fill="#ffffff" stroke="#0f0f14" strokeWidth="1.8" />
        <circle cx="38" cy="114" r="4.4" fill="#ffffff" stroke="#0f0f14" strokeWidth="1.8" />

        <path
          d="M39 42 C37 25 49 17 61 18 C73 17 84 25 82 41 C79 34 74 31 68 32 C64 27 55 26 50 31 C44 28 40 32 39 42 Z"
          fill="#0f0f14"
        />

        <path
          d="M45 41 Q51 37 57 41"
          fill="none"
          stroke="#0f0f14"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <path
          d="M63 41 Q69 37 75 41"
          fill="none"
          stroke="#0f0f14"
          strokeWidth="3"
          strokeLinecap="round"
        />

        <ellipse cx="51" cy="48" rx="3.2" ry="4" fill="#0f0f14" />
        <ellipse cx="69" cy="48" rx="3.2" ry="4" fill="#0f0f14" />
        <circle cx="52" cy="46.6" r="1" fill="#ffffff" />
        <circle cx="70" cy="46.6" r="1" fill="#ffffff" />

        <path
          d="M60 50 Q58 55 61 56"
          fill="none"
          stroke="#0f0f14"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <path
          d="M52 58 Q60 65 68 58"
          fill="none"
          stroke="#0f0f14"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
      </g>

      <circle cx="60" cy="60" r="57" fill="none" stroke="#0f0f14" strokeWidth="5" />
    </svg>
  );
}
