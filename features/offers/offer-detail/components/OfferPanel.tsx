"use client";

import { useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Box, Dialog, Drawer, IconButton, Stack, Typography } from "@mui/material";
import ArrowBackRoundedIcon from "@mui/icons-material/ArrowBackRounded";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import OpenInNewRoundedIcon from "@mui/icons-material/OpenInNewRounded";
import IosShareRoundedIcon from "@mui/icons-material/IosShareRounded";
import { COLORS, FONT_DISPLAY, RADIUS } from "@/shared/design/tokens";
import { buildSeriesIndex, offerKey } from "@/features/analytics/lib/deriveSeries";
import { useAllOffers } from "@/features/prices/hooks/usePrices";
import { useOfferLabels } from "@/features/offers/hooks/useOfferLabels";
import { stayRange, type Offer } from "@/features/offers/lib/offerModel";
import { eur, shortDate } from "@/shared/format/formatters";
import { useResortCard } from "@/features/resorts/hooks/useResortCard";
import { resortInfo } from "@/features/resorts/lib/resortCatalogue";
import { hotelPhotos } from "@/features/resorts/hotels/lib/hotelPhotos";
import { PhotoCarousel, type CarouselPhoto } from "@/features/resorts/hotels/components/PhotoCarousel";
import { hotelPlace } from "@/features/resorts/hotels/lib/hotelPlaces";
import { offerInclusions, type Inclusion } from "@/features/offers/inclusions/lib/packageInclusions";
import { HotelMap } from "@/features/resorts/hotels/components/HotelMap";
import { changeColor, changeLabel, hasMoved } from "@/features/offers/components/OfferRow";
import { OfferIcon } from "@/features/offers/components/OfferIcon";
import { CountryFlag } from "@/shared/flags/components/CountryFlag";
import { SaveButton } from "@/features/offers/saved/components/SaveButton";
import { OfferPriceHistory } from "@/features/offers/offer-detail/components/OfferPriceHistory";
import { OfferTags } from "@/features/offers/offer-detail/components/OfferTags";
import { ShareOfferDialog } from "@/features/offers/offer-detail/components/ShareOfferDialog";
import { OFFER_MAP_STRIP_HEIGHT_PX, OFFER_MEDIA_HEIGHT_PX, OFFER_PANEL_WIDTH_PX, PANEL_TRANSITION_MS } from "@/features/offers/offer-detail/constants";

export type OfferPanelSurface = "sheet" | "drawer";

export const OfferPanel = ({
  offer,
  siblings,
  onClose,
  onPick,
  surface = "sheet",
}: {
  offer: Offer | null;
  siblings: Offer[];
  onClose: () => void;
  onPick: (offer: Offer) => void;
  surface?: OfferPanelSurface;
}) => {
  const t = useTranslations("offerDetail");
  const rtl = useLocale() === "he";
  const labels = useOfferLabels();
  const history = useAllOffers();
  const [sharing, setSharing] = useState<string | null>(null);

  const points = useMemo(() => {
    if (!offer || !history.data) return [];
    const index = buildSeriesIndex(history.data);
    const series = index.byKey.get(offerKey(offer.source, offer.resortId, offer.departure, offer.nights));
    return (series?.points ?? []).map((point) => ({ day: point.day, total: Math.round(point.priceEur * offer.pax) }));
  }, [offer, history.data]);

  const others = useMemo(() => {
    if (!offer) return [];
    return siblings
      .filter(
        (other) =>
          other.key !== offer.key &&
          other.hotelKey === offer.hotelKey &&
          other.hotelKey !== "" &&
          other.departure === offer.departure
      )
      .sort((a, b) => a.total - b.total)
      .slice(0, 4);
  }, [offer, siblings]);

  const ownPhotos = hotelPhotos(offer?.hotelKey);
  const resort = resortInfo(offer?.resortKey);
  const gallery: CarouselPhoto[] = ownPhotos.map((photo) => ({ ...photo, caption: offer?.hotel }));
  const place = gallery.length === 0 ? hotelPlace(offer?.hotelKey, offer?.resortKey) : undefined;
  const included = offer ? offerInclusions(offer.source, offer.stated) : undefined;

  if (!offer) return null;

  const drawer = surface === "drawer";
  const Shell = drawer ? DrawerShell : DialogShell;

  return (
    <Shell onClose={onClose}>
      <Stack sx={{ height: "100%" }}>
        <Stack
          direction="row"
          spacing={0.5}
          alignItems="center"
          sx={{ px: 1.25, py: 1.1, bgcolor: COLORS.surface, borderBottom: `1px solid ${COLORS.border}` }}
        >
          <IconButton
            onClick={onClose}
            aria-label={drawer ? t("closeOffer") : t("backToList")}
            sx={{ color: COLORS.ink }}
          >
            {drawer ? <CloseRoundedIcon sx={{ fontSize: 20 }} /> : <ArrowBackRoundedIcon sx={{ fontSize: 20, ...(rtl && { transform: "scaleX(-1)" }) }} />}
          </IconButton>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography noWrap sx={{ fontSize: 15, fontWeight: 700, color: COLORS.ink, lineHeight: 1.3 }}>
              {offer.hotel ?? t("unnamedProperty")}
            </Typography>
            <Stack direction="row" alignItems="center" spacing={0.6} sx={{ minWidth: 0, fontSize: 12, color: COLORS.inkMuted }}>
              <Box
                component="button"
                type="button"
                onClick={() => useResortCard.getState().open(offer.resortKey, offer.resort)}
                sx={{
                  minWidth: 0,
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                  border: "none",
                  bgcolor: "transparent",
                  p: 0,
                  fontSize: 12,
                  fontWeight: 600,
                  color: COLORS.brand,
                  fontFamily: "inherit",
                  cursor: "pointer",
                }}
              >
                {offer.resort}
              </Box>
              <CountryFlag iso2={offer.iso2} title={offer.countryName} />
              <Box component="span" aria-hidden sx={{ color: COLORS.inkFaint }}>·</Box>
              <Box component="span" sx={{ whiteSpace: "nowrap" }}>{offer.brandName}</Box>
            </Stack>
          </Box>
          <SaveButton offer={offer} outlined />
          <Box
            component="button"
            type="button"
            onClick={() => setSharing(offer.key)}
            sx={{
              flex: "none",
              minHeight: 40,
              px: 1.5,
              display: "flex",
              alignItems: "center",
              gap: 0.6,
              borderRadius: `${RADIUS.pill}px`,
              border: `1px solid ${COLORS.borderStrong}`,
              bgcolor: "transparent",
              color: COLORS.ink,
              fontSize: 13,
              fontWeight: 600,
              fontFamily: "inherit",
              cursor: "pointer",
            }}
          >
            <IosShareRoundedIcon sx={{ fontSize: 17 }} />
            {t("share.short")}
          </Box>
        </Stack>

        <Box sx={{ flex: 1, minHeight: 0, position: "relative" }}>
        <Box sx={{ height: "100%", overflowY: "auto", WebkitOverflowScrolling: "touch", pb: 3 }}>
          <Box sx={{ px: 2, pt: 2, pb: 1.5 }}>
            <Stack direction="row" spacing={1.25} alignItems="baseline">
              <Typography
                sx={{ fontFamily: FONT_DISPLAY, fontSize: 33, fontWeight: 800, color: COLORS.ink, letterSpacing: "-0.02em", fontVariantNumeric: "tabular-nums" }}
              >
                {eur(offer.total)}
              </Typography>
              <Typography sx={{ fontSize: 13, color: COLORS.inkMuted }}>{t("totalFor", { pax: offer.pax })}</Typography>
            </Stack>
            <Stack direction="row" spacing={1.1} alignItems="center" sx={{ mt: 0.5 }}>
              <Typography sx={{ fontSize: 13, color: COLORS.inkMuted }}>
                {t("each", { price: eur(offer.perPerson) })}
              </Typography>
              {hasMoved(offer.pct) && (
                <Box
                  sx={{
                    minHeight: 25,
                    px: 1.1,
                    display: "inline-flex",
                    alignItems: "center",
                    borderRadius: 999,
                    bgcolor: offer.pct < 0 ? COLORS.positiveSoft : COLORS.negativeSoft,
                    color: changeColor(offer.pct),
                    fontSize: 12,
                    fontWeight: 600,
                  }}
                >
                  {t("overnight", { change: changeLabel(offer.pct) })}
                </Box>
              )}
            </Stack>
          </Box>

          <Box sx={{ px: 2, mt: 1.6, mb: 1, display: "flex", flexWrap: "wrap", gap: 0.9 }}>
            <Fact>{stayRange(offer.departure, offer.nights, rtl ? "←" : "→")}</Fact>
            {offer.nights && <Fact>{t("nights", { count: offer.nights })}</Fact>}
            <Fact>
              <OfferIcon name="people" size={14} /> {offer.pax}
            </Fact>
            <Fact>
              <OfferIcon name={offer.propertyType} size={14} /> {labels.propertyType(offer.propertyType)}
            </Fact>
          </Box>

          {included && (
            <Box sx={{ mx: 2, mt: 1.6, p: 2, bgcolor: COLORS.surface, border: `1px solid ${COLORS.border}`, borderRadius: `${RADIUS.lg}px` }}>
              <Typography sx={{ mb: 1.1, fontSize: 11, fontWeight: 700, letterSpacing: "0.07em", textTransform: "uppercase", color: COLORS.inkMuted }}>
                {t("inThePrice")}
              </Typography>
              <Stack spacing={0.7}>
                <Line
                  state={included.flights}
                  label={labels.flightsLine(included)}
                />
                <Line state={included.transfers} label={t("transfers")} />
                <Line
                  state={included.liftPass}
                  label={
                    offer.stated.liftPassDays
                      ? t("liftPassDays", { count: offer.stated.liftPassDays })
                      : t("liftPass")
                  }
                />
                <Line
                  state={offer.board === "unknown" ? "varies" : "yes"}
                  suffix={false}
                  label={offer.board === "unknown" ? t("mealsNotStated") : labels.board(offer.board)}
                />
              </Stack>

              {(offer.stated.airline || offer.stated.baggageKg !== undefined) && (
                <Typography sx={{ mt: 1, fontSize: 11.5, color: COLORS.inkMuted, lineHeight: 1.55 }}>
                  {offer.stated.airline ? `${t("flownBy", { airline: offer.stated.airline })} ` : ""}
                  {offer.stated.baggageKg !== undefined
                    ? offer.stated.cabinKg !== undefined
                      ? t("baggageWithCabin", { checked: offer.stated.baggageKg, cabin: offer.stated.cabinKg })
                      : t("baggage", { checked: offer.stated.baggageKg })
                    : ""}
                </Typography>
              )}

              <Typography sx={{ mt: 1, fontSize: 11.5, color: COLORS.inkMuted, lineHeight: 1.55 }}>
                {labels.boardDetail(offer.board)}
                {offer.boardRaw && offer.board !== "unknown" ? ` ${t("operatorCalls", { name: offer.boardRaw })}` : ""}
              </Typography>

              <Typography sx={{ mt: 0.5, fontSize: 11.5, color: COLORS.inkMuted, lineHeight: 1.55 }}>
                {t("pricedFor", { room: labels.room(offer.pax).toLocaleLowerCase(), pax: offer.pax })}
              </Typography>
              <Typography sx={{ mt: 1.2, fontSize: 11, color: COLORS.inkMuted, lineHeight: 1.55 }}>
                {labels.note(offer.source)}
              </Typography>
              {included.confidence !== "high" && (
                <Typography sx={{ mt: 0.6, fontSize: 10.5, color: COLORS.inkFaint, lineHeight: 1.5 }}>
                  {t("evidence", { evidence: labels.evidence(offer.source, included) })}
                </Typography>
              )}
            </Box>
          )}

          {gallery.length > 0 && (
            <Box sx={{ mx: 2, mt: 2.2, borderRadius: `${RADIUS.lg}px`, overflow: "hidden" }}>
              <PhotoCarousel photos={gallery} height={OFFER_MEDIA_HEIGHT_PX} />
            </Box>
          )}

          {place && (
            <Box sx={{ mx: 2, mt: 2.2, borderRadius: `${RADIUS.lg}px`, overflow: "hidden", border: `1px solid ${COLORS.border}` }}>
              <HotelMap place={place} hotel={offer.hotel} resort={resort?.name ?? offer.resort} height={OFFER_MAP_STRIP_HEIGHT_PX} />
            </Box>
          )}

          <Box sx={{ mt: 2.2 }}>
            <Card>
              <Stack direction="row" alignItems="baseline" justifyContent="space-between">
                <Typography sx={{ fontSize: 12, fontWeight: 600, color: COLORS.ink }}>
                  {t("historyTitle")}
                </Typography>
                <Typography sx={{ fontSize: 11, color: COLORS.inkMuted }}>
                  {points.length ? t("nightsWatched", { count: points.length }) : t("nightsWatchedPending")}
                </Typography>
              </Stack>
              <OfferPriceHistory points={points} isLoading={history.isLoading} />
            </Card>
          </Box>

          {others.length === 0 && (
            <Typography sx={{ px: 2, mt: 2.2, fontSize: 11.5, color: COLORS.inkFaint, lineHeight: 1.55 }}>
              {t("noComparison")}
            </Typography>
          )}

          {others.length > 0 && (
            <Box sx={{ px: 2, mt: 2.2 }}>
              <Typography sx={{ mb: 1.1, fontSize: 11, fontWeight: 700, letterSpacing: "0.07em", textTransform: "uppercase", color: COLORS.inkMuted }}>
                {t("otherOperators")}
              </Typography>
              <Box sx={{ border: `1px solid ${COLORS.border}`, borderRadius: `${RADIUS.lg}px`, overflow: "hidden", bgcolor: COLORS.surface }}>
                {others.map((other, index) => {
                  const diff = other.total - offer.total;
                  return (
                    <Box
                      key={other.key}
                      component="button"
                      type="button"
                      onClick={() => onPick(other)}
                      sx={{
                        width: "100%",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        px: 1.75,
                        py: 1.4,
                        textAlign: "left",
                        border: "none",
                        borderBottom: index === others.length - 1 ? "none" : `1px solid ${COLORS.border}`,
                        bgcolor: "transparent",
                        fontFamily: "inherit",
                        cursor: "pointer",
                      }}
                    >
                      <Box>
                        <Typography sx={{ fontSize: 13.5, fontWeight: 600, color: COLORS.ink }}>
                          {other.brandName}
                        </Typography>
                        <Typography sx={{ fontSize: 11, color: COLORS.inkMuted }}>
                          {shortDate(other.departure)}
                          {other.nights ? ` · ${t("nightsShort", { count: other.nights })}` : ""} · <OfferIcon name="people" size={12} /> {other.pax}
                        </Typography>
                      </Box>
                      <Box sx={{ textAlign: "right" }}>
                        <Typography sx={{ fontFamily: FONT_DISPLAY, fontSize: 15, fontWeight: 700, color: COLORS.ink, fontVariantNumeric: "tabular-nums" }}>
                          {eur(other.total)}
                        </Typography>
                        {diff !== 0 && (
                          <Typography sx={{ fontSize: 11, fontWeight: 600, color: diff < 0 ? COLORS.positive : COLORS.negative }}>
                            {t(diff < 0 ? "cheaper" : "dearer", { amount: eur(Math.abs(diff)) })}
                          </Typography>
                        )}
                      </Box>
                    </Box>
                  );
                })}
              </Box>
            </Box>
          )}

          <OfferTags key={offer.key} offerKey={offer.key} />
        </Box>

        <Box
          aria-hidden
          sx={{
            position: "absolute",
            left: 0,
            right: 0,
            bottom: 0,
            height: 28,
            pointerEvents: "none",
            background: `linear-gradient(to bottom, color-mix(in srgb, ${COLORS.canvas} 0%, transparent), ${COLORS.canvas})`,
          }}
        />
        </Box>

        <Stack direction="row" sx={{ px: 2, pt: 1.3, pb: "calc(16px + env(safe-area-inset-bottom))", borderTop: `1px solid ${COLORS.border}`, bgcolor: COLORS.canvas }}>
          <Box
            component={offer.url ? "a" : "button"}
            {...(offer.url ? { href: offer.url, target: "_blank", rel: "noopener noreferrer" } : { type: "button", disabled: true })}
            sx={{
              flex: 1,
              minWidth: 0,
              minHeight: 50,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 0.75,
              borderRadius: `${RADIUS.pill}px`,
              border: "none",
              textDecoration: "none",
              bgcolor: offer.url ? COLORS.brand : COLORS.border,
              color: offer.url ? COLORS.canvas : COLORS.inkMuted,
              fontSize: 14.5,
              fontWeight: 700,
              fontFamily: "inherit",
              cursor: offer.url ? "pointer" : "default",
            }}
          >
            {offer.url ? t("openOn", { brand: offer.brandName }) : t("noLink")}
            {offer.url && <OpenInNewRoundedIcon sx={{ fontSize: 17 }} />}
          </Box>
        </Stack>
        {sharing === offer.key && <ShareOfferDialog offer={offer} onClose={() => setSharing(null)} />}
      </Stack>
    </Shell>
  );
};

const DialogShell = ({ children, onClose }: { children: React.ReactNode; onClose: () => void }) => {
  return (
    <Dialog
      fullScreen
      open
      onClose={onClose}
      transitionDuration={PANEL_TRANSITION_MS}
      slotProps={{ paper: { sx: { bgcolor: COLORS.canvas, backgroundImage: "none", height: "100dvh" } } }}
    >
      {children}
    </Dialog>
  );
};

const DrawerShell = ({ children, onClose }: { children: React.ReactNode; onClose: () => void }) => {
  return (
    <Drawer
      anchor="right"
      open
      onClose={onClose}
      transitionDuration={PANEL_TRANSITION_MS}
      ModalProps={{ disableScrollLock: true }}
      sx={{ zIndex: (theme) => theme.zIndex.modal }}
      slotProps={{
        paper: {
          sx: {
            width: { xs: "100vw", sm: OFFER_PANEL_WIDTH_PX },
            maxWidth: "100vw",
            bgcolor: COLORS.canvas,
            backgroundImage: "none",
            borderLeft: `1px solid ${COLORS.border}`,
          },
        },
      }}
    >
      {children}
    </Drawer>
  );
};

const Line = ({ state, label, suffix = true }: { state: Inclusion; label: string; suffix?: boolean }) => {
  const t = useTranslations("offerDetail");
  const mark = state === "yes" ? "✓" : state === "no" ? "✕" : "?";
  const colour = state === "yes" ? COLORS.positive : state === "no" ? COLORS.negative : COLORS.inkMuted;
  return (
    <Stack direction="row" spacing={1} alignItems="center">
      <Box
        aria-hidden
        sx={{
          width: 18,
          height: 18,
          flexShrink: 0,
          borderRadius: "50%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          bgcolor: state === "yes" ? COLORS.positiveSoft : state === "no" ? COLORS.negativeSoft : COLORS.frost,
          color: colour,
          fontSize: 11,
          fontWeight: 800,
        }}
      >
        {mark}
      </Box>
      <Typography sx={{ fontSize: 12.5, color: state === "no" ? COLORS.inkMuted : COLORS.ink }}>
        {state === "varies" && suffix ? t("onSomePackages", { label }) : label}
      </Typography>
    </Stack>
  );
};

const Card = ({ children }: { children: React.ReactNode }) => {
  return (
    <Box sx={{ mx: 2, p: 2, bgcolor: COLORS.surface, border: `1px solid ${COLORS.border}`, borderRadius: `${RADIUS.lg}px` }}>
      {children}
    </Box>
  );
};

const Fact = ({ children }: { children: React.ReactNode }) => {
  return (
    <Box sx={{ minHeight: 31, px: 1.4, display: "inline-flex", alignItems: "center", borderRadius: 999, bgcolor: COLORS.frost }}>
      <Typography component="span" sx={{ display: "inline-flex", alignItems: "center", gap: 0.6, fontSize: 12, color: COLORS.ink }}>
        {children}
      </Typography>
    </Box>
  );
};
