import type { CommerceDomain } from "../../domain/shared/domain.js";

export type ModuleImplementationStatus =
  | "foundation_ready"
  | "implemented_first_vertical"
  | "planned_first_vertical"
  | "planned_core_module";

export interface CommerceModuleBoundary {
  domain: CommerceDomain;
  status: ModuleImplementationStatus;
  phase: number;
  ownsTransactions: boolean;
}

export const COMMERCE_MODULE_BOUNDARIES: readonly CommerceModuleBoundary[] = [
  {
    domain: "food",
    status: "implemented_first_vertical",
    phase: 6,
    ownsTransactions: true
  },
  {
    domain: "instamart",
    status: "planned_core_module",
    phase: 7,
    ownsTransactions: true
  },
  {
    domain: "dineout",
    status: "planned_core_module",
    phase: 8,
    ownsTransactions: true
  }
] as const;
