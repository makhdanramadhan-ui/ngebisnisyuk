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
        <clipPath id="mascot-mark-clip">
          <rect x="0" y="0" width="120" height="120" rx="26" />
        </clipPath>
      </defs>

      <rect x="0" y="0" width="120" height="120" rx="26" fill="#ffffff" />

      <g clipPath="url(#mascot-mark-clip)">
        <g transform="translate(10.08 0.55) scale(0.4538)">
          <rect
            x="98"
            y="82"
            width="24"
            height="28"
            rx="8"
            fill="#ffffff"
            stroke="#0f0f14"
            strokeWidth="3"
          />
          <polygon
            points="93,102 127,102 129,168 110,200 91,168"
            fill="#ffffff"
            stroke="#0f0f14"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <polygon points="102,106 118,106 121,134 110,180 99,134" fill="#0f0f14" />
          <path
            d="M54 138 C54 120 70 108 92 104 L110 185 L128 104 C150 108 166 120 166 138 L172 258 C172 268 164 274 154 274 L66 274 C56 274 48 268 48 258 Z"
            fill="#0f0f14"
          />
          <path
            d="M92 104 L110 185 L128 104"
            fill="none"
            stroke="#ffffff"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <ellipse
            cx="110"
            cy="58"
            rx="28"
            ry="30"
            fill="#ffffff"
            stroke="#0f0f14"
            strokeWidth="3"
          />
          <circle cx="82" cy="62" r="6" fill="#ffffff" stroke="#0f0f14" strokeWidth="3" />
          <circle cx="138" cy="62" r="6" fill="#ffffff" stroke="#0f0f14" strokeWidth="3" />
          <path
            d="M82 60 C79 38 93 24 110 26 C128 24 142 38 139 60 C136 47 130 41 122 42 C118 34 107 32 100 38 C94 33 85 38 83 48 C82 52 82 56 82 60 Z"
            fill="#0f0f14"
          />
          <path d="M96 29 C104 19 117 19 124 28 C117 25 108 27 101 33 Z" fill="#0f0f14" />
          <path
            d="M97 41 C103 32 116 30 124 37"
            fill="none"
            stroke="#ffffff"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M80 150 C72 190 66 220 64 248"
            fill="none"
            stroke="#ffffff"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M140 150 C148 190 154 220 156 248"
            fill="none"
            stroke="#ffffff"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <rect
            x="54"
            y="198"
            width="110"
            height="25"
            rx="12.5"
            fill="#0f0f14"
            stroke="#ffffff"
            strokeWidth="2.5"
            transform="rotate(-4 109 210)"
          />
          <rect
            x="56"
            y="223"
            width="110"
            height="25"
            rx="12.5"
            fill="#0f0f14"
            stroke="#ffffff"
            strokeWidth="2.5"
            transform="rotate(4 111 235)"
          />
          <ellipse
            cx="148"
            cy="207"
            rx="13"
            ry="11"
            fill="#ffffff"
            stroke="#0f0f14"
            strokeWidth="3"
          />
          <ellipse
            cx="74"
            cy="238"
            rx="13"
            ry="11"
            fill="#ffffff"
            stroke="#0f0f14"
            strokeWidth="3"
          />
          <path
            d="M143 203 C147 206 149 210 148 214"
            fill="none"
            stroke="#0f0f14"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
          <path
            d="M79 234 C75 237 73 241 74 245"
            fill="none"
            stroke="#0f0f14"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        </g>
      </g>

      <rect
        x="2"
        y="2"
        width="116"
        height="116"
        rx="24"
        fill="none"
        stroke="#0f0f14"
        strokeWidth="4"
      />
    </svg>
  );
}
