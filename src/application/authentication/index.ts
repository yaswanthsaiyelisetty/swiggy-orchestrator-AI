export interface AuthModuleBoundary {
  supportsOAuthPkce: boolean;
  supportsDynamicClientRegistration: boolean;
  phase: number;
}

export const AUTH_MODULE_BOUNDARY: AuthModuleBoundary = {
  supportsOAuthPkce: true,
  supportsDynamicClientRegistration: true,
  phase: 5
};

export {
  type OAuthStateRecord,
  type OAuthStateStore,
  type SwiggyTokenRecord,
  type SwiggyTokenStore
} from "./oauthStores.js";
export { createCodeChallenge, createOAuthState, createPkcePair, type PkcePair } from "./pkce.js";
export {
  SwiggyOAuthService,
  type BuildSwiggyAuthorizationUrlInput,
  type CompletedSwiggyAuthorization,
  type ExchangeSwiggyAuthorizationCodeInput,
  type ResolveSwiggyOAuthClientInput,
  type StartedSwiggyAuthorization,
  type SwiggyAuthStatus,
  type SwiggyLogoutResult,
  type SwiggyOAuthProviderClient,
  type SwiggyOAuthTokenResponse
} from "./swiggyOAuthService.js";
