import { z } from "zod";

import type {
  BuildSwiggyAuthorizationUrlInput,
  ExchangeSwiggyAuthorizationCodeInput,
  ResolveSwiggyOAuthClientInput,
  SwiggyOAuthProviderClient,
  SwiggyOAuthTokenResponse
} from "../../application/authentication/index.js";
import { DomainError } from "../../domain/shared/errors.js";
import type { FetchLike } from "./mcpClient.js";

export interface SwiggyOAuthHttpClientOptions {
  authorizationUrl: string;
  tokenUrl: string;
  registerUrl: string;
  logoutUrl: string;
  clientId: string | undefined;
  clientName: string;
  fetchImpl?: FetchLike;
}

const dynamicClientRegistrationResponseSchema = z
  .object({
    client_id: z.string().min(1)
  })
  .passthrough();

const tokenResponseSchema = z
  .object({
    access_token: z.string().min(1),
    token_type: z.literal("Bearer"),
    expires_in: z.number().int().positive(),
    scope: z.string().optional()
  })
  .passthrough();

export class SwiggyOAuthHttpClient implements SwiggyOAuthProviderClient {
  private readonly authorizationUrl: string;
  private readonly tokenUrl: string;
  private readonly registerUrl: string;
  private readonly logoutUrl: string;
  private readonly configuredClientId: string | undefined;
  private readonly clientName: string;
  private readonly fetchImpl: FetchLike;
  private cachedClientId: string | undefined;

  public constructor(options: SwiggyOAuthHttpClientOptions) {
    this.authorizationUrl = options.authorizationUrl;
    this.tokenUrl = options.tokenUrl;
    this.registerUrl = options.registerUrl;
    this.logoutUrl = options.logoutUrl;
    this.configuredClientId = options.clientId;
    this.clientName = options.clientName;
    this.fetchImpl = options.fetchImpl ?? fetch;
  }

  public async resolveClientId(input: ResolveSwiggyOAuthClientInput): Promise<string> {
    if (this.configuredClientId) {
      return this.configuredClientId;
    }

    if (this.cachedClientId) {
      return this.cachedClientId;
    }

    const response = await this.fetchImpl(this.registerUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json"
      },
      body: JSON.stringify({
        client_name: this.clientName,
        redirect_uris: [input.redirectUri],
        grant_types: ["authorization_code"],
        response_types: ["code"],
        token_endpoint_auth_method: "none",
        application_type: isLocalRedirectUri(input.redirectUri) ? "native" : "web",
        scope: input.scope
      })
    });

    if (!response.ok) {
      throw new DomainError({
        code: "SWIGGY_OAUTH_CLIENT_REGISTRATION_FAILED",
        category: "external_service",
        message: "Swiggy OAuth dynamic client registration failed.",
        severity: "warn",
        correlationId: undefined
      });
    }

    const body = dynamicClientRegistrationResponseSchema.parse(await response.json());
    this.cachedClientId = body.client_id;
    return body.client_id;
  }

  public buildAuthorizationUrl(input: BuildSwiggyAuthorizationUrlInput): string {
    const url = new URL(this.authorizationUrl);
    url.searchParams.set("response_type", "code");
    url.searchParams.set("client_id", input.clientId);
    url.searchParams.set("redirect_uri", input.redirectUri);
    url.searchParams.set("code_challenge", input.codeChallenge);
    url.searchParams.set("code_challenge_method", "S256");
    url.searchParams.set("state", input.state);
    url.searchParams.set("scope", input.scope);

    return url.toString();
  }

  public async exchangeAuthorizationCode(
    input: ExchangeSwiggyAuthorizationCodeInput
  ): Promise<SwiggyOAuthTokenResponse> {
    const response = await this.fetchImpl(this.tokenUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json"
      },
      body: JSON.stringify({
        grant_type: "authorization_code",
        code: input.code,
        code_verifier: input.codeVerifier,
        redirect_uri: input.redirectUri
      })
    });

    if (!response.ok) {
      throw new DomainError({
        code: "SWIGGY_OAUTH_TOKEN_EXCHANGE_FAILED",
        category: "authentication",
        message: "Swiggy OAuth token exchange failed.",
        severity: "warn",
        correlationId: undefined
      });
    }

    const body = tokenResponseSchema.parse(await response.json());

    return {
      accessToken: body.access_token,
      tokenType: body.token_type,
      expiresInSeconds: body.expires_in,
      scope: body.scope
    };
  }

  public async revokeToken(input: { accessToken: string }): Promise<{
    providerAccepted: boolean;
    statusCode: number;
  }> {
    const response = await this.fetchImpl(this.logoutUrl, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${input.accessToken}`,
        Accept: "application/json"
      }
    });

    return {
      providerAccepted: response.ok,
      statusCode: response.status
    };
  }
}

function isLocalRedirectUri(value: string): boolean {
  try {
    const url = new URL(value);
    return (
      (url.protocol === "http:" || url.protocol === "https:") &&
      (url.hostname === "localhost" || url.hostname === "127.0.0.1")
    );
  } catch {
    return false;
  }
}
