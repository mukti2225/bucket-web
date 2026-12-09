import React from "react";

export type FlowerKind =
  | "rose-red"
  | "rose-pink"
  | "tulip"
  | "sunflower"
  | "lily"
  | "lavender"
  | "babys-breath"
  | "eucalyptus";

export function FlowerSvg({
  kind,
  className = "w-14 h-14",
}: {
  kind: FlowerKind;
  className?: string;
}) {
  switch (kind) {
    case "rose-red":
    case "rose-pink": {
      const outer = kind === "rose-red" ? "#A63A3A" : "#E5989B";
      const mid = kind === "rose-red" ? "#C94C4C" : "#F4B8BA";
      const inner = kind === "rose-red" ? "#E06D6D" : "#FAD4D6";
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none">
          <path d="M32 36V60" stroke="#4D7258" strokeWidth="3" strokeLinecap="round" />
          <path d="M32 48C25 46 21 41 21 41C25 39 30 42 32 48Z" fill="#5D8768" />
          <circle cx="32" cy="24" r="16" fill={outer} />
          <circle cx="26" cy="21" r="10" fill={mid} />
          <circle cx="37" cy="22" r="9" fill={mid} />
          <circle cx="32" cy="27" r="9" fill={mid} />
          <path
            d="M27 23C27 19.5 30 17 33 18C36 19 37 23 34 25.5C31.5 27.5 28 26 28.5 23.5"
            stroke={inner}
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <circle cx="32" cy="23" r="4" fill={inner} />
        </svg>
      );
    }

    case "tulip":
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none">
          <path d="M32 34V60" stroke="#4D7258" strokeWidth="3" strokeLinecap="round" />
          <path d="M32 52C26 48 22 40 22 36C27 40 31 45 32 52Z" fill="#5D8768" />
          <path
            d="M20 18C20 12 24 9 26 15C28 9 36 9 38 15C40 9 44 12 44 18C44 29 39 35 32 35C25 35 20 29 20 18Z"
            fill="#F6E6D2"
            stroke="#DFC9AE"
            strokeWidth="1.5"
          />
          <path
            d="M26 16C28 11 36 11 38 16C38 25 35 32 32 32C29 32 26 25 26 16Z"
            fill="#FFF7EC"
          />
        </svg>
      );

    case "sunflower":
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none">
          <path d="M32 38V60" stroke="#4D7258" strokeWidth="3" strokeLinecap="round" />
          {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg) => (
            <ellipse
              key={deg}
              cx="32"
              cy="12"
              rx="4"
              ry="10"
              fill="#F3C13A"
              transform={`rotate(${deg} 32 24)`}
            />
          ))}
          <circle cx="32" cy="24" r="9.5" fill="#5C3D28" />
          <circle cx="32" cy="24" r="6.5" fill="#7A5236" />
        </svg>
      );

    case "lily":
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none">
          <path d="M32 36V60" stroke="#4D7258" strokeWidth="3" strokeLinecap="round" />
          {[0, 60, 120, 180, 240, 300].map((deg) => (
            <path
              key={deg}
              d="M32 24C27 16 28 7 32 5C36 7 37 16 32 24Z"
              fill="#FFFFFF"
              stroke="#E6DFD8"
              strokeWidth="1.2"
              transform={`rotate(${deg} 32 24)`}
            />
          ))}
          <circle cx="32" cy="24" r="3" fill="#E8C65B" />
        </svg>
      );

    case "lavender":
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none">
          <path d="M32 16V60" stroke="#5A7D64" strokeWidth="2.5" strokeLinecap="round" />
          {[12, 18, 24, 30, 36].map((y, idx) => (
            <g key={y}>
              <ellipse cx={idx % 2 === 0 ? 27 : 28} cy={y} rx="4" ry="3" fill="#A98ED1" />
              <ellipse cx={idx % 2 === 0 ? 37 : 36} cy={y + 2} rx="4" ry="3" fill="#9476C2" />
            </g>
          ))}
          <ellipse cx="32" cy="9" rx="3.5" ry="4" fill="#B9A1DD" />
        </svg>
      );

    case "babys-breath":
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none">
          <path d="M32 30V60M32 38L20 24M32 36L44 22M32 30L32 14" stroke="#6B8E71" strokeWidth="2" strokeLinecap="round" />
          {[
            [20, 24],
            [15, 20],
            [24, 18],
            [32, 14],
            [28, 10],
            [37, 11],
            [44, 22],
            [48, 18],
            [41, 15],
          ].map(([cx, cy], i) => (
            <circle key={i} cx={cx} cy={cy} r="3.5" fill="#FFFFFF" stroke="#E5E0D8" strokeWidth="1" />
          ))}
        </svg>
      );

    case "eucalyptus":
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none">
          <path d="M32 10V60" stroke="#567562" strokeWidth="2.5" strokeLinecap="round" />
          {[
            [24, 16, -20],
            [40, 20, 20],
            [23, 28, -25],
            [41, 32, 25],
            [25, 40, -20],
            [39, 44, 20],
          ].map(([cx, cy, rot], i) => (
            <ellipse
              key={i}
              cx={cx}
              cy={cy}
              rx="6.5"
              ry="4.5"
              fill={i % 2 === 0 ? "#7E9B84" : "#6D8B74"}
              transform={`rotate(${rot} ${cx} ${cy})`}
            />
          ))}
          <ellipse cx="32" cy="9" rx="4.5" ry="5.5" fill="#8AA68F" />
        </svg>
      );
  }
}
