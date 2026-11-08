export const NAMESPACES = [
  "common",
  "shell",
  "offers",
  "filters",
  "offerDetail",
  "resorts",
  "analytics",
  "brands",
] as const;

export type Namespace = (typeof NAMESPACES)[number];
