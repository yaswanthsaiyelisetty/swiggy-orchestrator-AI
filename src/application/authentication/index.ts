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
