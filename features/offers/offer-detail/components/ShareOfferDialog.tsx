"use client";

import { useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Box, Dialog, IconButton, Stack, Typography } from "@mui/material";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import IosShareRoundedIcon from "@mui/icons-material/IosShareRounded";
import LinkRoundedIcon from "@mui/icons-material/LinkRounded";
import DownloadRoundedIcon from "@mui/icons-material/DownloadRounded";
import CheckRoundedIcon from "@mui/icons-material/CheckRounded";
import { COLORS, RADIUS } from "@/shared/design/tokens";
import { stayRange, type Offer } from "@/features/offers/lib/offerModel";
import { useOfferLabels } from "@/features/offers/hooks/useOfferLabels";
import { offerInclusions } from "@/features/offers/inclusions/lib/packageInclusions";
import { BOARD_ICON } from "@/features/offers/inclusions/lib/board";
import { eur } from "@/shared/format/formatters";
import { canvasToBlob, drawShareCard, type ShareCardContent } from "@/features/offers/offer-detail/lib/shareCard";
import { offerShareUrl } from "@/features/offers/offer-detail/lib/offerTags";
import { COPIED_RESET_MS, SHARE_CARD_SIZE } from "@/features/offers/offer-detail/constants";

const fileNameFor = (offer: Offer): string => {
  const slug = `${offer.resort}-${offer.departure}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return `skisense-${slug || "offer"}.png`;
};

export const ShareOfferDialog = ({ offer, onClose }: { offer: Offer; onClose: () => void }) => {
  const t = useTranslations("offerDetail");
  const rtl = useLocale() === "he";
  const labels = useOfferLabels();
  const [image, setImage] = useState<{ url: string; blob: Blob } | null>(null);
  const [copied, setCopied] = useState(false);
  const [link, setLink] = useState("");
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const hotel = offer.hotel ?? t("unnamedProperty");
  const shareText = t("share.text", { hotel, resort: offer.resort, price: eur(offer.total), pax: offer.pax, brand: offer.brandName });
  const canShare = typeof navigator !== "undefined" && typeof navigator.share === "function";

  useEffect(() => {
    let cancelled = false;
    let objectUrl = "";
    const url = offerShareUrl(offer.key);
    const included = offerInclusions(offer.source, offer.stated);
    const items: string[] = [];
    if (included) {
      if (included.flights === "yes") items.push(labels.flightsLine(included));
      if (included.transfers === "yes") items.push(t("transfers"));
      if (included.liftPass === "yes") items.push(t("liftPass"));
    }
    if (offer.board !== "unknown") items.push(`${BOARD_ICON[offer.board]} ${labels.board(offer.board)}`);
    const content: ShareCardContent = {
      resort: `${offer.resort} ${offer.flag}`.trim(),
      hotel,
      operator: offer.brandName,
      price: eur(offer.total),
      priceNote: `${t("totalFor", { pax: offer.pax })} · ${t("each", { price: eur(offer.perPerson) })}`,
      facts: [stayRange(offer.departure, offer.nights, rtl ? "←" : "→"), offer.nights ? t("nights", { count: offer.nights }) : "", `👥 ${offer.pax}`]
        .filter(Boolean)
        .join("  ·  "),
      included: items,
      footer: new URL(url).host,
      rtl,
    };

    const render = async () => {
      await document.fonts?.ready;
      if (cancelled) return;
      const canvas = canvasRef.current ?? document.createElement("canvas");
      canvasRef.current = canvas;
      drawShareCard(canvas, content);
      const blob = await canvasToBlob(canvas);
      if (cancelled || !blob) return;
      objectUrl = URL.createObjectURL(blob);
      setLink(url);
      setImage({ url: objectUrl, blob });
    };
    void render();

    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [offer, hotel, rtl, labels, t]);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), COPIED_RESET_MS);
    return () => window.clearTimeout(timer);
  }, [copied]);

  const copyLink = async () => {
    const url = link || offerShareUrl(offer.key);
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      window.prompt(t("share.copyLink"), url);
    }
  };

  const download = () => {
    if (!image) return;
    const anchor = document.createElement("a");
    anchor.href = image.url;
    anchor.download = fileNameFor(offer);
    anchor.click();
  };

  const shareNative = async () => {
    const url = link || offerShareUrl(offer.key);
    const title = `${offer.resort} · ${offer.brandName}`;
    const file = image ? new File([image.blob], fileNameFor(offer), { type: "image/png" }) : null;
    try {
      if (file && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title, text: `${shareText}\n${url}` });
      } else {
        await navigator.share({ title, text: shareText, url });
      }
    } catch {
    }
  };

  return (
    <Dialog
      open
      onClose={onClose}
      fullWidth
      maxWidth="sm"
      slotProps={{
        paper: {
          sx: { bgcolor: COLORS.canvas, backgroundImage: "none", borderRadius: `${RADIUS.xl}px`, m: 2, width: "calc(100% - 32px)" },
        },
      }}
    >
      <Stack direction="row" alignItems="center" sx={{ pl: 3, pr: 1.5, pt: 1.5, pb: 0.5 }}>
        <Typography sx={{ flex: 1, fontSize: 16, fontWeight: 700, color: COLORS.ink }}>{t("share.title")}</Typography>
        <IconButton onClick={onClose} aria-label={t("share.close")} sx={{ color: COLORS.ink }}>
          <CloseRoundedIcon sx={{ fontSize: 20 }} />
        </IconButton>
      </Stack>

      <Box sx={{ px: 3 }}>
        <Box
          sx={{
            width: "100%",
            aspectRatio: `${SHARE_CARD_SIZE.width} / ${SHARE_CARD_SIZE.height}`,
            borderRadius: `${RADIUS.md}px`,
            overflow: "hidden",
            bgcolor: COLORS.frost,
          }}
        >
          {image && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={image.url} alt={shareText} style={{ display: "block", width: "100%", height: "100%" }} />
          )}
        </Box>
        <Typography sx={{ mt: 1.2, fontSize: 11.5, color: COLORS.inkMuted, lineHeight: 1.55 }}>{t("share.explain")}</Typography>
      </Box>

      <Stack spacing={1} sx={{ px: 3, pt: 1.75, pb: 3 }}>
        {canShare && (
          <ActionButton primary onClick={shareNative} icon={<IosShareRoundedIcon sx={{ fontSize: 18 }} />}>
            {t("share.native")}
          </ActionButton>
        )}
        <Stack direction="row" spacing={1}>
          <ActionButton
            primary={!canShare}
            onClick={copyLink}
            icon={copied ? <CheckRoundedIcon sx={{ fontSize: 18 }} /> : <LinkRoundedIcon sx={{ fontSize: 18 }} />}
          >
            {copied ? t("share.copied") : t("share.copyLink")}
          </ActionButton>
          <ActionButton onClick={download} disabled={!image} icon={<DownloadRoundedIcon sx={{ fontSize: 18 }} />}>
            {t("share.download")}
          </ActionButton>
        </Stack>
      </Stack>
    </Dialog>
  );
};

const ActionButton = ({
  children,
  icon,
  onClick,
  primary = false,
  disabled = false,
}: {
  children: React.ReactNode;
  icon: React.ReactNode;
  onClick: () => void;
  primary?: boolean;
  disabled?: boolean;
}) => {
  return (
    <Box
      component="button"
      type="button"
      onClick={onClick}
      disabled={disabled}
      sx={{
        flex: 1,
        minHeight: 46,
        px: 1.5,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        gap: 0.75,
        borderRadius: `${RADIUS.pill}px`,
        border: primary ? "none" : `1px solid ${COLORS.borderStrong}`,
        bgcolor: primary ? COLORS.brand : "transparent",
        color: primary ? COLORS.canvas : COLORS.ink,
        fontSize: 14,
        fontWeight: 700,
        fontFamily: "inherit",
        cursor: disabled ? "default" : "pointer",
        opacity: disabled ? 0.5 : 1,
      }}
    >
      {icon}
      {children}
    </Box>
  );
};
