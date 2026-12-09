"use client";

import type { ReactNode } from "react";
import { Box, Stack, Typography } from "@mui/material";
import { useLocale, useTranslations } from "next-intl";
import { COLORS, FONT_DISPLAY, RADIUS } from "@/shared/design/tokens";
import { shortDeparture, type Offer } from "@/features/offers/lib/offerModel";
import { useResortCard } from "@/features/resorts/hooks/useResortCard";
import { boardLabel } from "@/features/offers/inclusions/lib/board";
import { UNCHANGED_PCT } from "@/features/offers/constants";
import { OfferIcon } from "@/features/offers/components/OfferIcon";
import { CountryFlag } from "@/shared/flags/components/CountryFlag";
import { eur, ltr } from "@/shared/format/formatters";
import { SaveButton } from "@/features/offers/saved/components/SaveButton";

export const hasMoved = (pct: number | null): pct is number => pct !== null && Math.abs(pct) >= UNCHANGED_PCT;

export const changeColor = (pct: number): string => {
  return pct < 0 ? COLORS.positive : COLORS.negative;
};

export const changeLabel = (pct: number): string => {
  return ltr(`${pct > 0 ? "+" : "−"}${Math.abs(pct).toFixed(1)}%`);
};

export const OfferRow = ({
  offer,
  alt,
  onOpen,
  showBrand = true,
  note,
}: {
  offer: Offer;
  alt: boolean;
  onOpen: (offer: Offer) => void;
  showBrand?: boolean;
  note?: ReactNode;
}) => {
  const t = useTranslations("offers");
  const locale = useLocale();
  const nights = offer.nights ? t("units.nightsShort", { count: offer.nights }) : null;
  const title = offer.hotel && offer.hotel !== offer.brandName ? offer.hotel : offer.brandName;
  const openResort = () => useResortCard.getState().open(offer.resortKey, offer.resort);

  return (
    <Box
      role="button"
      tabIndex={0}
      onClick={() => onOpen(offer)}
      onKeyDown={(event: React.KeyboardEvent) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onOpen(offer);
        }
      }}
      sx={{
        width: "100%",
        display: "grid",
        gridTemplateColumns: "minmax(0, 1fr) auto auto",
        columnGap: "12px",
        rowGap: "3px",
        alignItems: "center",
        textAlign: "left",
        pl: 2,
        pr: 0.75,
        py: 1.4,
        border: "none",
        borderBottom: `1px solid ${COLORS.border}`,
        bgcolor: alt ? COLORS.surface : "transparent",
        fontFamily: "inherit",
        cursor: "pointer",
      }}
    >
      <Typography noWrap sx={{ gridColumn: 1, fontSize: 14.5, fontWeight: 700, color: COLORS.ink, minWidth: 0, lineHeight: 1.3 }}>
        {title}
      </Typography>

      <Box sx={{ gridRow: "1 / span 3", gridColumn: 2, textAlign: "right", alignSelf: "center" }}>
        <Typography
          sx={{
            fontFamily: FONT_DISPLAY,
            fontSize: 17,
            fontWeight: 700,
            color: COLORS.ink,
            fontVariantNumeric: "tabular-nums",
            lineHeight: 1.15,
          }}
        >
          {eur(offer.total)}
        </Typography>
        <Typography sx={{ fontSize: 11, color: COLORS.inkMuted, lineHeight: 1.4 }}>
          {t("table.forPax", { count: offer.pax })}
        </Typography>
        {hasMoved(offer.pct) && (
          <Typography sx={{ fontSize: 11, fontWeight: 700, color: changeColor(offer.pct), lineHeight: 1.4 }}>
            {changeLabel(offer.pct)}
          </Typography>
        )}
      </Box>

      <Box sx={{ gridRow: "1 / span 3", gridColumn: 3, alignSelf: "center" }}>
        <SaveButton offer={offer} />
      </Box>

      <Stack direction="row" alignItems="center" spacing={0.6} sx={{ gridColumn: 1, minWidth: 0, fontSize: 12.5, color: COLORS.inkMuted }}>
        <Box
          component="span"
          role="button"
          tabIndex={0}
          aria-label={t("row.aboutResort", { resort: offer.resort })}
          onClick={(event: React.MouseEvent) => {
            event.stopPropagation();
            openResort();
          }}
          onKeyDown={(event: React.KeyboardEvent) => {
            if (event.key === "Enter" || event.key === " ") {
              event.stopPropagation();
              event.preventDefault();
              openResort();
            }
          }}
          sx={{ flexShrink: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontWeight: 600, color: COLORS.ink, cursor: "pointer" }}
        >
          {offer.resort}
        </Box>
        <CountryFlag iso2={offer.iso2} title={offer.countryName} />
        {showBrand && (
          <>
            <Box component="span" aria-hidden sx={{ color: COLORS.inkFaint }}>·</Box>
            <Box component="span" sx={{ flexShrink: 0, whiteSpace: "nowrap" }}>{offer.brandName}</Box>
          </>
        )}
      </Stack>

      <Typography noWrap sx={{ gridColumn: 1, fontSize: 11.5, color: COLORS.inkMuted, minWidth: 0 }}>
        {shortDeparture(offer.departure)}
        {nights && ` · ${nights}`}
        {" · "}
        {offer.board === "unknown" ? (
          t("board.unknownShort")
        ) : (
          <>
            <OfferIcon name={offer.board} size={13} /> {boardLabel(t, offer.board).toLocaleLowerCase(locale)}
          </>
        )}
      </Typography>

      {note && <Box sx={{ gridColumn: "1 / -1", mt: 0.4 }}>{note}</Box>}
    </Box>
  );
};

export const OfferRowSkeleton = ({ alt }: { alt: boolean }) => {
  return (
    <Stack
      spacing={0.8}
      sx={{ px: 2, py: 1.5, borderBottom: `1px solid ${COLORS.border}`, bgcolor: alt ? COLORS.surface : "transparent" }}
    >
      <Box sx={{ width: "55%", height: 13, borderRadius: `${RADIUS.sm}px`, bgcolor: COLORS.border }} />
      <Box sx={{ width: "40%", height: 11, borderRadius: `${RADIUS.sm}px`, bgcolor: COLORS.border, opacity: 0.6 }} />
      <Box sx={{ width: "70%", height: 11, borderRadius: `${RADIUS.sm}px`, bgcolor: COLORS.border, opacity: 0.45 }} />
    </Stack>
  );
};
