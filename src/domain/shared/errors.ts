export const ERROR_CATEGORIES = [
  "input",
  "authentication",
  "commerce_domain",
  "external_service",
  "persistence",
  "safety",
  "internal"
] as const;

export type ErrorCategory = (typeof ERROR_CATEGORIES)[number];

export type ErrorSeverity = "info" | "warn" | "error" | "critical";

export interface SafeErrorEnvelope {
  code: string;
  category: ErrorCategory;
  message: string;
  severity: ErrorSeverity;
  correlationId: string | undefined;
}

export class DomainError extends Error {
  public readonly code: string;
  public readonly category: ErrorCategory;
  public readonly severity: ErrorSeverity;
  public readonly correlationId: string | undefined;

  public constructor(envelope: SafeErrorEnvelope) {
    super(envelope.message);
    this.name = "DomainError";
    this.code = envelope.code;
    this.category = envelope.category;
    this.severity = envelope.severity;
    this.correlationId = envelope.correlationId;
  }
}

export function toSafeErrorEnvelope(
  error: unknown,
  fallbackCorrelationId?: string
): SafeErrorEnvelope {
  if (error instanceof DomainError) {
    return {
      code: error.code,
      category: error.category,
      message: error.message,
      severity: error.severity,
      correlationId: error.correlationId ?? fallbackCorrelationId
    };
  }

  return {
    code: "INTERNAL_UNEXPECTED_ERROR",
    category: "internal",
    message: "An unexpected internal error occurred.",
    severity: "error",
    correlationId: fallbackCorrelationId
  };
}
