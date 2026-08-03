import crypto from "node:crypto";

export interface ProtectedToken {
  value: string;
  encrypted: boolean;
}

export interface TokenCipher {
  readonly encrypted: boolean;
  protect(plaintext: string): ProtectedToken;
  reveal(token: ProtectedToken): string;
}

export class LocalOnlyTokenCipher implements TokenCipher {
  public readonly encrypted = false;

  public protect(plaintext: string): ProtectedToken {
    return {
      value: `local:${Buffer.from(plaintext, "utf8").toString("base64url")}`,
      encrypted: false
    };
  }

  public reveal(token: ProtectedToken): string {
    if (!token.value.startsWith("local:")) {
      throw new Error("Unsupported local token format.");
    }

    return Buffer.from(token.value.slice("local:".length), "base64url").toString("utf8");
  }
}

export class AesGcmTokenCipher implements TokenCipher {
  public readonly encrypted = true;
  private readonly key: Buffer;

  public constructor(keyMaterial: string) {
    this.key = parseAes256Key(keyMaterial);
  }

  public protect(plaintext: string): ProtectedToken {
    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv("aes-256-gcm", this.key, iv);
    const ciphertext = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
    const authTag = cipher.getAuthTag();

    return {
      value: [
        "aes-256-gcm",
        iv.toString("base64url"),
        authTag.toString("base64url"),
        ciphertext.toString("base64url")
      ].join(":"),
      encrypted: true
    };
  }

  public reveal(token: ProtectedToken): string {
    const [scheme, ivText, authTagText, ciphertextText] = token.value.split(":");

    if (scheme !== "aes-256-gcm" || !ivText || !authTagText || !ciphertextText) {
      throw new Error("Unsupported encrypted token format.");
    }

    const decipher = crypto.createDecipheriv(
      "aes-256-gcm",
      this.key,
      Buffer.from(ivText, "base64url")
    );
    decipher.setAuthTag(Buffer.from(authTagText, "base64url"));

    return Buffer.concat([
      decipher.update(Buffer.from(ciphertextText, "base64url")),
      decipher.final()
    ]).toString("utf8");
  }
}

export function createTokenCipher(keyMaterial: string | undefined): TokenCipher {
  if (!keyMaterial) {
    return new LocalOnlyTokenCipher();
  }

  return new AesGcmTokenCipher(keyMaterial);
}

function parseAes256Key(keyMaterial: string): Buffer {
  const trimmed = keyMaterial.trim();
  const hex = /^[0-9a-f]{64}$/i.test(trimmed) ? Buffer.from(trimmed, "hex") : undefined;
  const base64 = tryDecodeBase64(trimmed);
  const utf8 = Buffer.from(trimmed, "utf8");
  const candidates = [hex, base64, utf8].filter((candidate): candidate is Buffer =>
    Boolean(candidate)
  );
  const key = candidates.find((candidate) => candidate.length === 32);

  if (!key) {
    throw new Error("TOKEN_ENCRYPTION_KEY must decode to exactly 32 bytes.");
  }

  return key;
}

function tryDecodeBase64(value: string): Buffer | undefined {
  try {
    const decoded = Buffer.from(value, "base64");
    return decoded.length > 0 ? decoded : undefined;
  } catch {
    return undefined;
  }
}
