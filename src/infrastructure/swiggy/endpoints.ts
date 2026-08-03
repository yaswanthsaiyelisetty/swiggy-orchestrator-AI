import type { AppConfig } from "../../config/environment.js";
import type { CommerceDomain } from "../../domain/shared/domain.js";

export interface SwiggyMcpEndpoints {
  food: string;
  instamart: string;
  dineout: string;
}

export interface SwiggyOAuthEndpoints {
  authorizationUrl: string;
  tokenUrl: string;
  registerUrl: string;
  logoutUrl: string;
}

export function getSwiggyMcpEndpoints(config: AppConfig): SwiggyMcpEndpoints {
  return {
    food: config.swiggy.foodUrl,
    instamart: config.swiggy.instamartUrl,
    dineout: config.swiggy.dineoutUrl
  };
}

export function getEndpointForDomain(
  endpoints: SwiggyMcpEndpoints,
  domain: CommerceDomain
): string {
  return endpoints[domain];
}

export function getSwiggyOAuthEndpoints(config: AppConfig): SwiggyOAuthEndpoints {
  const baseUrl = config.swiggy.mcpBaseUrl.replace(/\/+$/, "");

  return {
    authorizationUrl: `${baseUrl}/auth/authorize`,
    tokenUrl: `${baseUrl}/auth/token`,
    registerUrl: `${baseUrl}/auth/register`,
    logoutUrl: `${baseUrl}/auth/logout`
  };
}
