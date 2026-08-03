export type WhatsAppWebhookChallengeResult =
  | { ok: true; challenge: string }
  | { ok: false; reason: "missing_verify_token" | "invalid_request" };

export interface VerifyWhatsAppWebhookChallengeInput {
  mode: string | undefined;
  verifyToken: string | undefined;
  challenge: string | undefined;
  expectedVerifyToken: string | undefined;
}

export function verifyWhatsAppWebhookChallenge(
  input: VerifyWhatsAppWebhookChallengeInput
): WhatsAppWebhookChallengeResult {
  if (!input.expectedVerifyToken) {
    return { ok: false, reason: "missing_verify_token" };
  }

  if (
    input.mode !== "subscribe" ||
    input.verifyToken !== input.expectedVerifyToken ||
    !input.challenge
  ) {
    return { ok: false, reason: "invalid_request" };
  }

  return {
    ok: true,
    challenge: input.challenge
  };
}
