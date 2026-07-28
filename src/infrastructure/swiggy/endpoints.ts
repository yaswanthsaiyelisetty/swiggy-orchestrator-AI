import type { AppConfig } from "../../config/environment.js";
import type { CommerceDomain } from "../../domain/shared/domain.js";

export interface SwiggyMcpEndpoints {
  food: string;
  instamart: string;
  dineout: string;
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
