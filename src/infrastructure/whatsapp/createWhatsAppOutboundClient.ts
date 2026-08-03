import type { AppConfig } from "../../config/environment.js";
import type { WhatsAppOutboundClient } from "../../application/whatsapp/types.js";
import { WhatsAppCloudApiClient } from "./cloudApiWhatsAppClient.js";
import { NoopWhatsAppOutboundClient } from "./noopWhatsAppOutboundClient.js";

export function createWhatsAppOutboundClient(config: AppConfig): WhatsAppOutboundClient {
  if (!config.whatsapp.phoneNumberId || !config.whatsapp.accessToken) {
    return new NoopWhatsAppOutboundClient();
  }

  return new WhatsAppCloudApiClient({
    graphBaseUrl: config.whatsapp.graphBaseUrl,
    apiVersion: config.whatsapp.apiVersion,
    phoneNumberId: config.whatsapp.phoneNumberId,
    accessToken: config.whatsapp.accessToken
  });
}
