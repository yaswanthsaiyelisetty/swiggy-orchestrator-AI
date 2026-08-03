import crypto from "node:crypto";

const TOTAL_KEYS = [
  "total",
  "totalAmount",
  "grandTotal",
  "payableAmount",
  "toPay",
  "orderTotal",
  "billTotal",
  "cartTotal"
] as const;

export function createFoodCartSnapshotHash(cartData: unknown): string {
  return crypto.createHash("sha256").update(stableStringify(cartData)).digest("hex");
}

export function extractFoodCartTotalInr(cartData: unknown): number | undefined {
  if (typeof cartData === "number" && Number.isFinite(cartData)) {
    return cartData;
  }

  if (!cartData || typeof cartData !== "object") {
    return undefined;
  }

  const record = cartData as Record<string, unknown>;

  for (const key of TOTAL_KEYS) {
    const value = record[key];
    const total = readNumericAmount(value);

    if (total !== undefined) {
      return total;
    }
  }

  for (const value of Object.values(record)) {
    if (value && typeof value === "object") {
      const nested = extractFoodCartTotalInr(value);

      if (nested !== undefined) {
        return nested;
      }
    }
  }

  return undefined;
}

export function stableStringify(value: unknown): string {
  if (value === null || typeof value !== "object") {
    return JSON.stringify(value);
  }

  if (Array.isArray(value)) {
    return `[${value.map((item) => stableStringify(item)).join(",")}]`;
  }

  const record = value as Record<string, unknown>;
  const entries = Object.keys(record)
    .sort()
    .map((key) => `${JSON.stringify(key)}:${stableStringify(record[key])}`);

  return `{${entries.join(",")}}`;
}

function readNumericAmount(value: unknown): number | undefined {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }

  if (typeof value === "string") {
    const parsed = Number(value.replace(/[^\d.]/g, ""));
    return Number.isFinite(parsed) ? parsed : undefined;
  }

  if (value && typeof value === "object") {
    const record = value as Record<string, unknown>;
    return readNumericAmount(record.value ?? record.amount ?? record.inr);
  }

  return undefined;
}
