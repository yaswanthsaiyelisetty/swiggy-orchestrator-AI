import { Router } from "express";

import type { SwiggyOAuthService } from "../../application/authentication/index.js";
import { DomainError } from "../../domain/shared/errors.js";

export interface OAuthRouterDependencies {
  swiggyOAuthService: SwiggyOAuthService;
}

function readQueryString(value: unknown): string | undefined {
  if (typeof value === "string") {
    return value;
  }

  if (Array.isArray(value) && typeof value[0] === "string") {
    return value[0];
  }

  return undefined;
}

function wantsJson(acceptHeader: string | undefined, responseMode: string | undefined): boolean {
  return responseMode === "json" || Boolean(acceptHeader?.includes("application/json"));
}

function requireUserId(value: string | undefined): string {
  if (!value) {
    throw new DomainError({
      code: "OAUTH_USER_ID_REQUIRED",
      category: "input",
      message: "userId is required.",
      severity: "warn",
      correlationId: undefined
    });
  }

  return value;
}

export function createOAuthRouter({ swiggyOAuthService }: OAuthRouterDependencies): Router {
  const router = Router();

  router.get("/oauth/swiggy/connect", async (request, response, next) => {
    try {
      const started = await swiggyOAuthService.startAuthorization({
        userId: requireUserId(readQueryString(request.query.userId))
      });

      if (wantsJson(request.header("accept"), readQueryString(request.query.response_mode))) {
        response.status(200).json({
          authorizationUrl: started.authorizationUrl,
          state: started.state,
          expiresAt: started.expiresAt.toISOString(),
          scope: started.scope
        });
        return;
      }

      response.redirect(302, started.authorizationUrl);
    } catch (error) {
      next(error);
    }
  });

  router.get("/oauth/swiggy/reauth", async (request, response, next) => {
    try {
      const started = await swiggyOAuthService.startAuthorization({
        userId: requireUserId(readQueryString(request.query.userId))
      });

      response.status(200).json({
        authorizationUrl: started.authorizationUrl,
        state: started.state,
        expiresAt: started.expiresAt.toISOString(),
        scope: started.scope,
        reason: "reauth_required"
      });
    } catch (error) {
      next(error);
    }
  });

  router.get("/oauth/swiggy/callback", async (request, response, next) => {
    try {
      const code = readQueryString(request.query.code);
      const state = readQueryString(request.query.state);

      if (!code || !state) {
        throw new DomainError({
          code: "OAUTH_CALLBACK_INVALID",
          category: "input",
          message: "OAuth callback requires code and state.",
          severity: "warn",
          correlationId: undefined
        });
      }

      const completed = await swiggyOAuthService.completeAuthorization({ code, state });

      response.status(200).json({
        connected: completed.connected,
        userId: completed.userId,
        tokenType: completed.tokenType,
        scope: completed.scope,
        expiresAt: completed.expiresAt.toISOString()
      });
    } catch (error) {
      next(error);
    }
  });

  router.get("/oauth/swiggy/status", async (request, response, next) => {
    try {
      const status = await swiggyOAuthService.getStatus(
        requireUserId(readQueryString(request.query.userId))
      );

      response.status(200).json({
        connected: status.connected,
        expiresAt: status.expiresAt?.toISOString(),
        secondsUntilExpiry: status.secondsUntilExpiry,
        reauthRequired: status.reauthRequired,
        scope: status.scope
      });
    } catch (error) {
      next(error);
    }
  });

  router.post("/oauth/swiggy/logout", async (request, response, next) => {
    try {
      const body = request.body as { userId?: unknown };
      const result = await swiggyOAuthService.logout(requireUserId(readBodyString(body.userId)));

      response.status(200).json({
        userId: result.userId,
        connected: false,
        localTokenDeleted: result.localTokenDeleted,
        providerAccepted: result.providerAccepted,
        statusCode: result.statusCode
      });
    } catch (error) {
      next(error);
    }
  });

  return router;
}

function readBodyString(value: unknown): string | undefined {
  return typeof value === "string" ? value : undefined;
}
