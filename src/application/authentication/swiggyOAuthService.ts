import crypto from "node:crypto";

import { DomainError } from "../../domain/shared/errors.js";
import { createOAuthState, createPkcePair, type RandomBytes } from "./pkce.js";
import type { OAuthStateStore, SwiggyTokenRecord, SwiggyTokenStore } from "./oauthStores.js";

export interface ResolveSwiggyOAuthClientInput {
  redirectUri: string;
  scope: string;
}

export interface BuildSwiggyAuthorizationUrlInput {
  clientId: string;
  redirectUri: string;
  codeChallenge: string;
  state: string;
  scope: string;
}

export interface ExchangeSwiggyAuthorizationCodeInput {
  code: string;
  codeVerifier: string;
  redirectUri: string;
}

export interface SwiggyOAuthTokenResponse {
  accessToken: string;
  tokenType: "Bearer";
  expiresInSeconds: number;
  scope: string | undefined;
}

export interface RevokeSwiggyTokenInput {
  accessToken: string;
}

export interface SwiggyOAuthProviderClient {
  resolveClientId(input: ResolveSwiggyOAuthClientInput): Promise<string>;
  buildAuthorizationUrl(input: BuildSwiggyAuthorizationUrlInput): string;
  exchangeAuthorizationCode(
    input: ExchangeSwiggyAuthorizationCodeInput
  ): Promise<SwiggyOAuthTokenResponse>;
  revokeToken(
    input: RevokeSwiggyTokenInput
  ): Promise<{ providerAccepted: boolean; statusCode: number }>;
}

export interface SwiggyOAuthServiceOptions {
  redirectUri: string | undefined;
  scope: string;
  stateTtlSeconds: number;
  oauthClient: SwiggyOAuthProviderClient;
  stateStore: OAuthStateStore;
  tokenStore: SwiggyTokenStore;
  now?: () => Date;
  randomBytes?: RandomBytes;
}

export interface StartSwiggyAuthorizationInput {
  userId: string;
}

export interface StartedSwiggyAuthorization {
  userId: string;
  authorizationUrl: string;
  state: string;
  scope: string;
  expiresAt: Date;
}

export interface CompleteSwiggyAuthorizationInput {
  code: string;
  state: string;
}

export interface CompletedSwiggyAuthorization {
  userId: string;
  connected: true;
  tokenType: "Bearer";
  scope: string;
  expiresAt: Date;
}

export interface SwiggyAuthStatus {
  connected: boolean;
  expiresAt: Date | undefined;
  secondsUntilExpiry: number | undefined;
  reauthRequired: boolean;
  scope: string | undefined;
}

export interface SwiggyLogoutResult {
  userId: string;
  localTokenDeleted: boolean;
  providerAccepted: boolean;
  statusCode: number | undefined;
}

const TOKEN_REFRESH_WINDOW_SECONDS = 60;

export class SwiggyOAuthService {
  private readonly redirectUri: string | undefined;
  private readonly scope: string;
  private readonly stateTtlSeconds: number;
  private readonly oauthClient: SwiggyOAuthProviderClient;
  private readonly stateStore: OAuthStateStore;
  private readonly tokenStore: SwiggyTokenStore;
  private readonly now: () => Date;
  private readonly randomBytes: RandomBytes;

  public constructor(options: SwiggyOAuthServiceOptions) {
    this.redirectUri = options.redirectUri;
    this.scope = options.scope;
    this.stateTtlSeconds = options.stateTtlSeconds;
    this.oauthClient = options.oauthClient;
    this.stateStore = options.stateStore;
    this.tokenStore = options.tokenStore;
    this.now = options.now ?? (() => new Date());
    this.randomBytes = options.randomBytes ?? crypto.randomBytes;
  }

  public async startAuthorization(
    input: StartSwiggyAuthorizationInput
  ): Promise<StartedSwiggyAuthorization> {
    const redirectUri = this.requireRedirectUri();
    const clientId = await this.oauthClient.resolveClientId({
      redirectUri,
      scope: this.scope
    });
    const now = this.now();
    const pkce = createPkcePair(this.randomBytes);
    const state = createOAuthState(this.randomBytes);
    const expiresAt = new Date(now.getTime() + this.stateTtlSeconds * 1000);

    await this.stateStore.save({
      state,
      userId: input.userId,
      codeVerifier: pkce.codeVerifier,
      codeChallenge: pkce.codeChallenge,
      clientId,
      redirectUri,
      scope: this.scope,
      createdAt: now,
      expiresAt
    });

    return {
      userId: input.userId,
      authorizationUrl: this.oauthClient.buildAuthorizationUrl({
        clientId,
        redirectUri,
        codeChallenge: pkce.codeChallenge,
        state,
        scope: this.scope
      }),
      state,
      scope: this.scope,
      expiresAt
    };
  }

  public async completeAuthorization(
    input: CompleteSwiggyAuthorizationInput
  ): Promise<CompletedSwiggyAuthorization> {
    const now = this.now();
    const stateRecord = await this.stateStore.consume(input.state, now);

    if (!stateRecord) {
      throw new DomainError({
        code: "SWIGGY_OAUTH_STATE_INVALID",
        category: "authentication",
        message: "OAuth state is invalid, expired, or already used.",
        severity: "warn",
        correlationId: undefined
      });
    }

    const token = await this.oauthClient.exchangeAuthorizationCode({
      code: input.code,
      codeVerifier: stateRecord.codeVerifier,
      redirectUri: stateRecord.redirectUri
    });
    const tokenRecord: SwiggyTokenRecord = {
      userId: stateRecord.userId,
      accessToken: token.accessToken,
      tokenType: token.tokenType,
      scope: token.scope ?? stateRecord.scope,
      issuedAt: now,
      expiresAt: new Date(now.getTime() + token.expiresInSeconds * 1000)
    };

    await this.tokenStore.save(tokenRecord);

    return {
      userId: tokenRecord.userId,
      connected: true,
      tokenType: tokenRecord.tokenType,
      scope: tokenRecord.scope,
      expiresAt: tokenRecord.expiresAt
    };
  }

  public async getStatus(userId: string): Promise<SwiggyAuthStatus> {
    const token = await this.tokenStore.get(userId);

    if (!token) {
      return {
        connected: false,
        expiresAt: undefined,
        secondsUntilExpiry: undefined,
        reauthRequired: true,
        scope: undefined
      };
    }

    const secondsUntilExpiry = Math.floor(
      (token.expiresAt.getTime() - this.now().getTime()) / 1000
    );
    const reauthRequired = secondsUntilExpiry <= TOKEN_REFRESH_WINDOW_SECONDS;

    return {
      connected: !reauthRequired,
      expiresAt: token.expiresAt,
      secondsUntilExpiry,
      reauthRequired,
      scope: token.scope
    };
  }

  public async getRequiredAccessToken(userId: string): Promise<string> {
    const token = await this.tokenStore.get(userId);

    if (!token) {
      throw new DomainError({
        code: "SWIGGY_OAUTH_TOKEN_MISSING",
        category: "authentication",
        message: "User must connect their Swiggy account before Swiggy commerce actions.",
        severity: "warn",
        correlationId: undefined
      });
    }

    const secondsUntilExpiry = Math.floor(
      (token.expiresAt.getTime() - this.now().getTime()) / 1000
    );

    if (secondsUntilExpiry <= TOKEN_REFRESH_WINDOW_SECONDS) {
      throw new DomainError({
        code: "SWIGGY_OAUTH_REAUTH_REQUIRED",
        category: "authentication",
        message: "Swiggy authorization has expired or is about to expire.",
        severity: "warn",
        correlationId: undefined
      });
    }

    return token.accessToken;
  }

  public async logout(userId: string): Promise<SwiggyLogoutResult> {
    const token = await this.tokenStore.get(userId);

    if (!token) {
      return {
        userId,
        localTokenDeleted: false,
        providerAccepted: false,
        statusCode: undefined
      };
    }

    const providerResult = await this.oauthClient.revokeToken({
      accessToken: token.accessToken
    });
    const localTokenDeleted = await this.tokenStore.delete(userId);

    return {
      userId,
      localTokenDeleted,
      providerAccepted: providerResult.providerAccepted,
      statusCode: providerResult.statusCode
    };
  }

  private requireRedirectUri(): string {
    if (!this.redirectUri) {
      throw new DomainError({
        code: "SWIGGY_OAUTH_REDIRECT_URI_MISSING",
        category: "input",
        message: "SWIGGY_OAUTH_REDIRECT_URI must be configured before starting OAuth.",
        severity: "warn",
        correlationId: undefined
      });
    }

    return this.redirectUri;
  }
}
