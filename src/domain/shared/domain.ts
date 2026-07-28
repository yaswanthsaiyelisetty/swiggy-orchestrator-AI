export const SUPPORTED_DOMAINS = ["food", "instamart", "dineout"] as const;

export type CommerceDomain = (typeof SUPPORTED_DOMAINS)[number];

export const PLANNED_DOMAIN_SEQUENCE: readonly CommerceDomain[] = [
  "food",
  "instamart",
  "dineout"
] as const;
