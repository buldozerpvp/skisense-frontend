import type { OffersT } from "@/features/offers/lib/offersTranslator";

export type BoardBasis =
  | "room-only"
  | "breakfast"
  | "half-board"
  | "full-board"
  | "all-inclusive"
  | "unknown";

export const BOARD_ICON: Record<BoardBasis, string> = {
  "room-only": "🛏",
  breakfast: "🥐",
  "half-board": "🍽",
  "full-board": "🍽",
  "all-inclusive": "🥂",
  unknown: "–",
};

export const BOARD_ORDER: BoardBasis[] = [
  "room-only",
  "breakfast",
  "half-board",
  "full-board",
  "all-inclusive",
  "unknown",
];

const PATTERNS: [RegExp, BoardBasis][] = [
  [/הכל\s*כלול|all\s*inclusive|^AIIND$/i, "all-inclusive"],
  [
    /בוקר\s*,?\s*צהריים\s*וערב|פנסיון\s*מלא|full\s*board|^FB$|^PC(RM)?IND$/i,
    "full-board",
  ],
  [
    /חצי\s*פנסיון|בוקר\s*וערב|half\s*board|^HB$|^DP(RM)?IND$/i,
    "half-board",
  ],
  [
    /ארוחו?ת[\s-]*בוקר|לינה\s*וארוחת|bed\s*(and|&)\s*breakfast|B\s*&\s*B|breakfast|^BB$/i,
    "breakfast",
  ],
  [/לינה\s*בלב|room\s*only|self[-\s]?catering|^LOC$/i, "room-only"],
];

export const normaliseBoard = (raw: string | undefined): BoardBasis => {
  if (!raw) return "unknown";
  const text = raw.trim();
  for (const [pattern, board] of PATTERNS) {
    if (pattern.test(text)) return board;
  }
  return "unknown";
};

const SOURCE_DEFAULT: Record<string, BoardBasis> = {
  clubmed: "all-inclusive",
};

export const boardFor = (source: string, raw: string | undefined): BoardBasis => {
  const fromRow = normaliseBoard(raw);
  if (fromRow !== "unknown") return fromRow;
  return SOURCE_DEFAULT[source] ?? "unknown";
};

export const boardLabel = (t: OffersT, board: BoardBasis): string => {
  return t(`board.label.${board}`);
};

export const boardDetail = (t: OffersT, board: BoardBasis): string => {
  return t(`board.detail.${board}`);
};

export const roomName = (t: OffersT, pax: number): string => {
  return t("room.label", { pax });
};

export const roomShortName = (t: OffersT, pax: number): string => {
  return t("room.short", { pax });
};

