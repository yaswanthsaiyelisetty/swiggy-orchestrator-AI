export const RUNTIME_MODES = ["mock", "live_read", "live_transaction"] as const;

export type RuntimeMode = (typeof RUNTIME_MODES)[number];

export interface RuntimeSafetyFlags {
  enableLiveTransactions: boolean;
  enableOrderPlacement: boolean;
  enableBooking: boolean;
}

export function destructiveOperationsEnabled(
  mode: RuntimeMode,
  flags: RuntimeSafetyFlags
): boolean {
  return mode === "live_transaction" && flags.enableLiveTransactions;
}
