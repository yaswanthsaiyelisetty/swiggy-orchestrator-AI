import crypto from "node:crypto";

const TOTAL_KEYS = new Set([
  "total",
  "totalAmount",
  "grandTotal",
  "payableAmount",
  "toPay",
  "orderTotal",
  "billTotal",
  "cartTotal",
  "finalAmount",
  "totalToPay"
]);

const PAYMENT_COLLECTION_KEYS = new Set([
  "availablePaymentMethods",
  "paymentMethods",
  "allMethods",
  "methods"
]);

export function createInstamartCartSnapshotHash(cartData: unknown): string {
  return crypto.createHash("sha256").update(stableStringify(cartData)).digest("hex");
}

export function extractInstamartCartTotalInr(cartData: unknown): number | undefined {
  return extractTotal(cartData);
}

export function extractInstamartPaymentMethodLabels(paymentData: unknown): readonly string[] {
  return [...extractPaymentLabels(paymentData)].filter((value) => value.length > 0).sort();
}

export function instamartCashPaymentAvailable(paymentData: unknown): boolean {
  return extractInstamartPaymentMethodLabels(paymentData).some((label) => {
    const normalized = label.toLowerCase();

    return normalized === "cash" || normalized === "cod" || normalized.includes("cash on delivery");
  });
}

export function stableStringify(value: unknown): string {
  if (value === null || typeof value !== "object") {
    return JSON.stringify(value);
  }

  if (Array.isArray(value)) {
    return `[${value.map((item) => stableStringify(item)).join(",")}]`;
  }

  const record = value as Record<string, unknown>;

  return `{${Object.keys(record)
    .sort()
    .map((key) => `${JSON.stringify(key)}:${stableStringify(record[key])}`)
    .join(",")}}`;
}

function extractTotal(value: unknown): number | undefined {
  if (!value || typeof value !== "object") {
    return undefined;
  }

  if (Array.isArray(value)) {
    for (const item of value) {
      const nested = extractTotal(item);

      if (nested !== undefined) {
        return nested;
      }
    }

    return undefined;
  }

  const record = value as Record<string, unknown>;

  for (const [key, entry] of Object.entries(record)) {
    if (TOTAL_KEYS.has(key)) {
      const numeric = readNumber(entry);

      if (numeric !== undefined) {
        return numeric;
      }
    }
  }

  for (const entry of Object.values(record)) {
    const nested = extractTotal(entry);

    if (nested !== undefined) {
      return nested;
    }
  }

  return undefined;
}

function extractPaymentLabels(value: unknown): Set<string> {
  const labels = new Set<string>();
  collectPaymentLabels(value, labels);
  return labels;
}

function collectPaymentLabels(value: unknown, labels: Set<string>): void {
  if (!value || typeof value !== "object") {
    return;
  }

  if (Array.isArray(value)) {
    for (const item of value) {
      collectPaymentMethodValue(item, labels);
    }

    return;
  }

  const record = value as Record<string, unknown>;

  if (record.cod && typeof record.cod === "object") {
    collectPaymentMethodValue(record.cod, labels);
  }

  for (const [key, entry] of Object.entries(record)) {
    if (PAYMENT_COLLECTION_KEYS.has(key)) {
      collectPaymentMethodValue(entry, labels);
      continue;
    }

    collectPaymentLabels(entry, labels);
  }
}

function collectPaymentMethodValue(value: unknown, labels: Set<string>): void {
  if (typeof value === "string") {
    labels.add(value);
    return;
  }

  if (Array.isArray(value)) {
    for (const item of value) {
      collectPaymentMethodValue(item, labels);
    }

    return;
  }

  if (!value || typeof value !== "object") {
    return;
  }

  const record = value as Record<string, unknown>;

  for (const key of ["id", "method", "paymentMethod", "type", "name", "label"]) {
    const entry = record[key];

    if (typeof entry === "string") {
      labels.add(entry);
    }
  }
}

function readNumber(value: unknown): number | undefined {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }

  if (typeof value === "string") {
    const normalized = Number(value.replace(/[^\d.]/g, ""));

    return Number.isFinite(normalized) ? normalized : undefined;
  }

  if (value && typeof value === "object" && "value" in value) {
    return readNumber((value as { value?: unknown }).value);
  }

  return undefined;
}
