"use client";

import { useMemo } from "react";
import { useTranslations } from "next-intl";
import type { PropertyType } from "@/features/prices/lib/priceTypes";
import { boardDetail, boardLabel, roomName, roomShortName, type BoardBasis } from "@/features/offers/inclusions/lib/board";
import {
  departsFromLabel,
  flightLabel,
  flightsLineLabel,
  inclusionEvidence,
  inclusionNote,
  inclusionStateLabel,
  type FlightStatus,
  type Inclusion,
  type SourceInclusions,
} from "@/features/offers/inclusions/lib/packageInclusions";
import { propertyTypeLabel } from "@/features/offers/lib/hotelLabels";
import { sortLabel, type OfferSort } from "@/features/offers/lib/offerModel";

export const useOfferLabels = () => {
  const t = useTranslations("offers");
  return useMemo(
    () => ({
      t,
      board: (board: BoardBasis) => boardLabel(t, board),
      boardDetail: (board: BoardBasis) => boardDetail(t, board),
      room: (pax: number) => roomName(t, pax),
      roomShort: (pax: number) => roomShortName(t, pax),
      flight: (state: FlightStatus) => flightLabel(t, state),
      inclusionState: (state: Inclusion) => inclusionStateLabel(t, state),
      note: (source: string) => inclusionNote(t, source),
      evidence: (source: string, inclusions: SourceInclusions) => inclusionEvidence(t, source, inclusions),
      departsFrom: (inclusions: SourceInclusions) => departsFromLabel(t, inclusions),
      flightsLine: (inclusions: SourceInclusions) => flightsLineLabel(t, inclusions),
      propertyType: (type: PropertyType) => propertyTypeLabel(t, type),
      sort: (sort: OfferSort) => sortLabel(t, sort),
    }),
    [t]
  );
};

export const useBoardLabel = () => {
  return useOfferLabels().board;
};
