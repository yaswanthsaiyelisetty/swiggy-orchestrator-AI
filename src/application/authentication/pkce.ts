import crypto from "node:crypto";

export interface PkcePair {
  codeVerifier: string;
  codeChallenge: string;
  codeChallengeMethod: "S256";
}

export type RandomBytes = (size: number) => Buffer;

export function createCodeChallenge(codeVerifier: string): string {
  return crypto.createHash("sha256").update(codeVerifier).digest("base64url");
}

export function createPkcePair(randomBytes: RandomBytes = crypto.randomBytes): PkcePair {
  const codeVerifier = randomBytes(32).toString("base64url");

  return {
    codeVerifier,
    codeChallenge: createCodeChallenge(codeVerifier),
    codeChallengeMethod: "S256"
  };
}

export function createOAuthState(randomBytes: RandomBytes = crypto.randomBytes): string {
  return randomBytes(32).toString("base64url");
}
