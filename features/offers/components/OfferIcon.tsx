import type { BoardBasis } from "@/features/offers/inclusions/lib/board";
import type { PropertyType } from "@/features/prices/lib/priceTypes";

export type OfferIconName = BoardBasis | PropertyType | "flight" | "stay" | "people";

const BED = (
  <>
    <path d="M3 18V7M3 14h18v4M21 14v-2a3 3 0 0 0-3-3h-7v5" />
    <circle cx="7" cy="11" r="2" />
  </>
);

const STROKES: Record<Exclude<OfferIconName, "flight">, React.ReactNode> = {
  "room-only": BED,
  stay: BED,
  breakfast: (
    <>
      <path d="M4 9h11v4a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z" />
      <path d="M15 10h2a2.5 2.5 0 0 1 0 5h-2.3M8 3v3M11 3v3" />
    </>
  ),
  "half-board": (
    <>
      <path d="M6 3v6a2 2 0 0 0 4 0V3M8 11v10" />
      <path d="M18 21V3c-2.2 1.2-3 4-3 8h3" />
    </>
  ),
  "full-board": (
    <>
      <circle cx="12" cy="12" r="4.5" />
      <path d="M3 4v5a1.5 1.5 0 0 0 3 0V4M4.5 10.5V20M21 4c-1.6 1-2.2 3-2.2 6H21v10" />
    </>
  ),
  "all-inclusive": <path d="M7 3h10l-1 7a4 4 0 0 1-8 0zM12 14v7M8.5 21h7" />,
  unknown: <path d="M7 12h10" />,
  hotel: (
    <>
      <path d="M4 21V4h11v17M15 9h5v12M2 21h20" />
      <path d="M8 8h3M8 12h3M8 16h3" />
    </>
  ),
  club: (
    <>
      <path d="M4 21 20 5M8 21 21 8" />
      <path d="m3 18 3 3M7 18l3 3" />
    </>
  ),
  apartment: (
    <>
      <path d="M5 21V3h14v18M2 21h20" />
      <path d="M9 7h2M13 7h2M9 11h2M13 11h2M9 15h2M13 15h2" />
    </>
  ),
  chalet: (
    <>
      <path d="M2 11 12 3l10 8M5 9v12h14V9" />
      <path d="M10 21v-5h4v5" />
    </>
  ),
  people: (
    <>
      <circle cx="9" cy="8" r="3.2" />
      <path d="M3 20a6 6 0 0 1 12 0M16 4.5a3 3 0 0 1 0 6M18 14a5.5 5.5 0 0 1 3 6" />
    </>
  ),
};

const FLIGHT =
  "M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5z";

export const OfferIcon = ({ name, size = 15, className }: { name: OfferIconName; size?: number; className?: string }) => {
  const filled = name === "flight";
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      aria-hidden
      className={className}
      fill={filled ? "currentColor" : "none"}
      stroke={filled ? "none" : "currentColor"}
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{ flex: "none", display: "inline-block", verticalAlign: "-0.18em" }}
    >
      {filled ? <path d={FLIGHT} /> : STROKES[name]}
    </svg>
  );
};
