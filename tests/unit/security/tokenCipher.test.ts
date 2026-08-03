import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  AesGcmTokenCipher,
  LocalOnlyTokenCipher,
  createTokenCipher
} from "../../../src/infrastructure/security/tokenCipher.js";

describe("token ciphers", () => {
  it("encrypts and decrypts tokens with AES-GCM", () => {
    const cipher = new AesGcmTokenCipher("12345678901234567890123456789012");
    const protectedToken = cipher.protect("secret-access-token");

    assert.equal(protectedToken.encrypted, true);
    assert.notEqual(protectedToken.value, "secret-access-token");
    assert.equal(cipher.reveal(protectedToken), "secret-access-token");
  });

  it("uses a local-only reversible cipher when no key is configured", () => {
    const cipher = createTokenCipher(undefined);
    const protectedToken = cipher.protect("dev-token");

    assert.ok(cipher instanceof LocalOnlyTokenCipher);
    assert.equal(protectedToken.encrypted, false);
    assert.equal(cipher.reveal(protectedToken), "dev-token");
  });

  it("rejects invalid AES key material", () => {
    assert.throws(() => new AesGcmTokenCipher("too-short"));
  });
});
