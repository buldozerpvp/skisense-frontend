import type { ReactNode } from "react";
import { ClubMedContent } from "@/features/brands/clubmed/components/ClubMedContent";
import { BrandOffers } from "@/features/brands/components/BrandOffers";

export const brandContentRegistry: Record<string, () => ReactNode> = {
  clubmed: () => <ClubMedContent />,
  skideal: () => <BrandOffers slug="skideal" />,
  pingwin: () => <BrandOffers slug="pingwin" />,
  issta: () => <BrandOffers slug="issta" />,
  belambra: () => <BrandOffers slug="belambra" />,
  "ofir-tours": () => <BrandOffers slug="ofir-tours" />,
};
