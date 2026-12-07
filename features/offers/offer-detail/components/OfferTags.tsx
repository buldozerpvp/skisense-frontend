"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Box, InputBase, Stack, Typography } from "@mui/material";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import SellOutlinedIcon from "@mui/icons-material/SellOutlined";
import { COLORS, RADIUS } from "@/shared/design/tokens";
import { bookingIdentity, tagId, tagsForOffer } from "@/features/offers/offer-detail/lib/offerTags";
import { useLoadOfferTags, useOfferTags } from "@/features/offers/offer-detail/hooks/useOfferTags";
import { OFFER_TAG_MAX_LENGTH } from "@/features/offers/offer-detail/constants";

export const OfferTags = ({ offerKey }: { offerKey: string }) => {
  const t = useTranslations("offerDetail.tags");
  useLoadOfferTags();
  const tags = useOfferTags((state) => state.tags);
  const [draft, setDraft] = useState("");
  const [moved, setMoved] = useState<string | null>(null);

  const mine = tagsForOffer(tags, offerKey);
  const canAdd = tagId(draft) !== "";

  const add = () => {
    const id = tagId(draft);
    if (!id) return;
    const previous = tags[id];
    const elsewhere = previous !== undefined && bookingIdentity(previous.key) !== bookingIdentity(offerKey);
    if (useOfferTags.getState().assign(draft, offerKey)) {
      setMoved(elsewhere ? draft.trim() : null);
      setDraft("");
    }
  };

  return (
    <Box sx={{ mx: 2, mt: 2.2, p: 2, bgcolor: COLORS.surface, border: `1px solid ${COLORS.border}`, borderRadius: `${RADIUS.lg}px` }}>
      <Stack direction="row" spacing={0.75} alignItems="center" sx={{ mb: 0.6 }}>
        <SellOutlinedIcon sx={{ fontSize: 15, color: COLORS.inkMuted }} />
        <Typography sx={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.07em", textTransform: "uppercase", color: COLORS.inkMuted }}>
          {t("title")}
        </Typography>
      </Stack>
      <Typography sx={{ fontSize: 11.5, color: COLORS.inkMuted, lineHeight: 1.55 }}>{t("explain")}</Typography>

      {mine.length > 0 && (
        <Box sx={{ mt: 1.2, display: "flex", flexWrap: "wrap", gap: 0.75 }}>
          {mine.map(([id, tag]) => (
            <Box
              key={id}
              component="button"
              type="button"
              onClick={() => useOfferTags.getState().remove(id)}
              aria-label={t("remove", { tag: tag.label })}
              title={t("remove", { tag: tag.label })}
              sx={{
                minHeight: 30,
                px: 1.25,
                display: "inline-flex",
                alignItems: "center",
                gap: 0.5,
                borderRadius: `${RADIUS.pill}px`,
                border: "none",
                bgcolor: COLORS.frost,
                color: COLORS.ink,
                fontSize: 12.5,
                fontWeight: 600,
                fontFamily: "inherit",
                cursor: "pointer",
              }}
            >
              <bdi>#{tag.label}</bdi>
              <CloseRoundedIcon sx={{ fontSize: 14, color: COLORS.inkMuted }} />
            </Box>
          ))}
        </Box>
      )}

      <Stack
        component="form"
        direction="row"
        spacing={0.75}
        onSubmit={(event: React.FormEvent) => {
          event.preventDefault();
          add();
        }}
        sx={{ mt: 1.3 }}
      >
        <InputBase
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder={t("placeholder")}
          inputProps={{ "aria-label": t("placeholder"), maxLength: OFFER_TAG_MAX_LENGTH, enterKeyHint: "done" }}
          sx={{
            flex: 1,
            minWidth: 0,
            minHeight: 40,
            px: 1.5,
            fontSize: 16,
            color: COLORS.ink,
            border: `1px solid ${COLORS.borderStrong}`,
            borderRadius: `${RADIUS.pill}px`,
          }}
        />
        <Box
          component="button"
          type="submit"
          disabled={!canAdd}
          sx={{
            flexShrink: 0,
            minHeight: 40,
            px: 2,
            borderRadius: `${RADIUS.pill}px`,
            border: "none",
            bgcolor: canAdd ? COLORS.brand : COLORS.border,
            color: canAdd ? COLORS.canvas : COLORS.inkMuted,
            fontSize: 13,
            fontWeight: 700,
            fontFamily: "inherit",
            cursor: canAdd ? "pointer" : "default",
          }}
        >
          {t("add")}
        </Box>
      </Stack>

      {moved && (
        <Typography sx={{ mt: 0.8, fontSize: 11, color: COLORS.inkFaint }}>{t("moved", { tag: moved })}</Typography>
      )}
    </Box>
  );
};
