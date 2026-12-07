import { FLAG_HEIGHT_PX, FLAG_VIEWBOX } from "@/shared/flags/constants";

const vertical = (a: string, b: string, c: string) => (
  <>
    <rect width="10" height="20" fill={a} />
    <rect x="10" width="10" height="20" fill={b} />
    <rect x="20" width="10" height="20" fill={c} />
  </>
);

const horizontal = (a: string, b: string, c: string) => (
  <>
    <rect width="30" height="6.67" fill={a} />
    <rect y="6.67" width="30" height="6.67" fill={b} />
    <rect y="13.33" width="30" height="6.67" fill={c} />
  </>
);

const SUN_RAYS = [0, 45, 90, 135, 180, 225, 270, 315];

const PAINTS: Record<string, React.ReactNode> = {
  FR: vertical("#0055A4", "#FFFFFF", "#EF4135"),
  IT: vertical("#009246", "#FFFFFF", "#CE2B37"),
  AD: vertical("#10069F", "#FEDD00", "#D50032"),
  AT: horizontal("#ED2939", "#FFFFFF", "#ED2939"),
  BG: horizontal("#FFFFFF", "#00966E", "#D62612"),
  CH: (
    <>
      <rect width="30" height="20" fill="#DA291C" />
      <path d="M13 4h4v4.5h4.5v4H17V17h-4v-4.5H8.5v-4H13z" fill="#FFFFFF" />
    </>
  ),
  GE: (
    <>
      <rect width="30" height="20" fill="#FFFFFF" />
      <path d="M13 0h4v8h13v4H17v8h-4v-8H0V8h13z" fill="#E8112D" />
      <path
        d="M5.5 2.5h2V4H9v2H7.5v1.5h-2V6H4V4h1.5zM22.5 2.5h2V4H26v2h-1.5v1.5h-2V6H21V4h1.5zM5.5 12.5h2V14H9v2H7.5v1.5h-2V16H4v-2h1.5zM22.5 12.5h2V14H26v2h-1.5v1.5h-2V16H21v-2h1.5z"
        fill="#E8112D"
      />
    </>
  ),
  MK: (
    <>
      <rect width="30" height="20" fill="#D20000" />
      {SUN_RAYS.map((angle) => (
        <path key={angle} d="M15 10 13.6 -4h2.8z" fill="#FFE600" transform={`rotate(${angle} 15 10)`} />
      ))}
      <circle cx="15" cy="10" r="3.4" fill="#FFE600" stroke="#D20000" strokeWidth="0.8" />
    </>
  ),
  CA: (
    <>
      <rect width="30" height="20" fill="#FFFFFF" />
      <rect width="7.5" height="20" fill="#D52B1E" />
      <rect x="22.5" width="7.5" height="20" fill="#D52B1E" />
      <path
        d="M15 4.5 16.2 7l1.8-.6-.7 3.3 1.8-1 .4 1.4 1.5-.3-.8 2 1 .6-3.4 2.4.3 1.3L16 15.6 15.4 18h-.8l-.6-2.4-2.1.5.3-1.3-3.4-2.4 1-.6-.8-2 1.5.3.4-1.4 1.8 1-.7-3.3 1.8.6z"
        fill="#D52B1E"
      />
    </>
  ),
};

export const CountryFlag = ({
  iso2,
  title,
  height = FLAG_HEIGHT_PX,
  className,
}: {
  iso2: string | undefined;
  title?: string;
  height?: number;
  className?: string;
}) => {
  if (!iso2 || !(iso2 in PAINTS)) return null;
  const clipId = `ss-flag-clip-${iso2}`;
  return (
    <svg
      viewBox={FLAG_VIEWBOX}
      width={height * 1.5}
      height={height}
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      className={className}
      style={{ flex: "none", display: "inline-block", verticalAlign: "-0.12em" }}
    >
      {title && <title>{title}</title>}
      <clipPath id={clipId}>
        <rect width="30" height="20" rx="3" />
      </clipPath>
      <g clipPath={`url(#${clipId})`}>{PAINTS[iso2]}</g>
      <rect x="0.5" y="0.5" width="29" height="19" rx="2.6" fill="none" stroke="rgba(12,39,66,0.2)" />
    </svg>
  );
};
