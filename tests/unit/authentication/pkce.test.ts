import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { createCodeChallenge, createOAuthState, createPkcePair } from "../../../src/index.js";

describe("PKCE helpers", () => {
  it("creates S256 code challenges from OAuth verifiers", () => {
    assert.equal(
      createCodeChallenge("test-verifier"),
      "JBbiqONGWPaAmwXk_8bT6UnlPfrn65D32eZlJS-zGG0"
    );
  });

  it("generates verifier, challenge, and opaque OAuth state values", () => {
    const random = (size: number) => Buffer.alloc(size, 7);
    const pkce = createPkcePair(random);
    const state = createOAuthState(random);

    assert.equal(pkce.codeVerifier, "BwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwc");
    assert.equal(pkce.codeChallengeMethod, "S256");
    assert.equal(pkce.codeChallenge, createCodeChallenge(pkce.codeVerifier));
    assert.equal(state, "BwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwc");
  });
});
