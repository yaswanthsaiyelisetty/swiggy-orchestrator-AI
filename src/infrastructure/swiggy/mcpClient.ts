import crypto from "node:crypto";

import { DomainError } from "../../domain/shared/errors.js";
import type { CommerceDomain } from "../../domain/shared/domain.js";
import { getSwiggyMcpTool, type SwiggyMcpRetryClass } from "../../domain/swiggy/mcpTools.js";
import { getEndpointForDomain, type SwiggyMcpEndpoints } from "./endpoints.js";

export type FetchLike = (url: string, init: RequestInit) => Promise<Response>;

export interface SwiggyMcpClientOptions {
  endpoints: SwiggyMcpEndpoints;
  timeoutMs: number;
  fetchImpl?: FetchLike;
  createRequestId?: () => string;
}

export interface CallSwiggyMcpToolInput {
  domain: CommerceDomain;
  toolName: string;
  toolArguments: Record<string, unknown>;
  accessToken: string;
  confirmationAccepted?: boolean | undefined;
  correlationId?: string | undefined;
}

export interface SwiggyMcpToolCallResult {
  domain: CommerceDomain;
  toolName: string;
  retryClass: SwiggyMcpRetryClass;
  jsonRpcId: string;
  result: unknown;
}

interface JsonRpcResponse {
  jsonrpc?: string;
  id?: string | number | null;
  result?: unknown;
  error?: {
    code?: number;
    message?: string;
    data?: unknown;
  };
}

export class SwiggyMcpClient {
  private readonly endpoints: SwiggyMcpEndpoints;
  private readonly timeoutMs: number;
  private readonly fetchImpl: FetchLike;
  private readonly createRequestId: () => string;

  public constructor(options: SwiggyMcpClientOptions) {
    this.endpoints = options.endpoints;
    this.timeoutMs = options.timeoutMs;
    this.fetchImpl = options.fetchImpl ?? fetch;
    this.createRequestId = options.createRequestId ?? (() => crypto.randomUUID());
  }

  public async callTool(input: CallSwiggyMcpToolInput): Promise<SwiggyMcpToolCallResult> {
    const tool = getSwiggyMcpTool(input.domain, input.toolName);

    if (!tool) {
      throw new DomainError({
        code: "SWIGGY_MCP_TOOL_NOT_ALLOWLISTED",
        category: "safety",
        message: `Tool ${input.toolName} is not allowlisted for ${input.domain}.`,
        severity: "warn",
        correlationId: input.correlationId
      });
    }

    if (tool.requiresConfirmation && !input.confirmationAccepted) {
      throw new DomainError({
        code: "SWIGGY_MCP_CONFIRMATION_REQUIRED",
        category: "safety",
        message: `Tool ${input.toolName} requires an explicit confirmation before it can be called.`,
        severity: "warn",
        correlationId: input.correlationId
      });
    }

    const endpoint = getEndpointForDomain(this.endpoints, input.domain);
    const jsonRpcId = this.createRequestId();
    const response = await this.postJsonRpc(endpoint, input.accessToken, {
      jsonrpc: "2.0",
      id: jsonRpcId,
      method: "tools/call",
      params: {
        name: input.toolName,
        arguments: input.toolArguments
      }
    });

    if (response.error) {
      if (response.error.code === -32001) {
        throw new DomainError({
          code: "SWIGGY_MCP_REAUTH_REQUIRED",
          category: "authentication",
          message: "Swiggy MCP requires the user to re-authenticate.",
          severity: "warn",
          correlationId: input.correlationId
        });
      }

      throw new DomainError({
        code: "SWIGGY_MCP_JSON_RPC_ERROR",
        category: "external_service",
        message: "Swiggy MCP returned a JSON-RPC error.",
        severity: "warn",
        correlationId: input.correlationId
      });
    }

    return {
      domain: input.domain,
      toolName: input.toolName,
      retryClass: tool.retryClass,
      jsonRpcId,
      result: response.result
    };
  }

  private async postJsonRpc(
    endpoint: string,
    accessToken: string,
    body: Record<string, unknown>
  ): Promise<JsonRpcResponse> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), this.timeoutMs);

    try {
      const response = await this.fetchImpl(endpoint, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
          Accept: "application/json"
        },
        body: JSON.stringify(body),
        signal: controller.signal
      });

      if (response.status === 401) {
        throw new DomainError({
          code: "SWIGGY_MCP_REAUTH_REQUIRED",
          category: "authentication",
          message: "Swiggy MCP rejected the access token.",
          severity: "warn",
          correlationId: undefined
        });
      }

      if (!response.ok) {
        throw new DomainError({
          code: "SWIGGY_MCP_HTTP_ERROR",
          category: "external_service",
          message: "Swiggy MCP request failed.",
          severity: "warn",
          correlationId: undefined
        });
      }

      return (await response.json()) as JsonRpcResponse;
    } catch (error) {
      if (error instanceof DomainError) {
        throw error;
      }

      throw new DomainError({
        code: "SWIGGY_MCP_NETWORK_ERROR",
        category: "external_service",
        message: "Swiggy MCP request could not be completed.",
        severity: "warn",
        correlationId: undefined
      });
    } finally {
      clearTimeout(timeout);
    }
  }
}
