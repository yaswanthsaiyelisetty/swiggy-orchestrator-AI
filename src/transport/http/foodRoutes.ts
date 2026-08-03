import { Router } from "express";
import { z } from "zod";

import type { SwiggyOAuthService } from "../../application/authentication/index.js";
import type { FoodOrderingService } from "../../application/food/index.js";
import {
  createPendingActionId,
  createSessionId,
  createUserId
} from "../../domain/users/identity.js";

export interface FoodRouterDependencies {
  foodOrderingService: FoodOrderingService;
  swiggyOAuthService: SwiggyOAuthService;
}

const userScopedSchema = z.object({
  userId: z.string().min(1)
});

const addressSearchSchema = userScopedSchema.extend({
  addressId: z.string().min(1),
  query: z.string().min(1).max(160),
  offset: z.number().int().nonnegative().optional()
});

const menuSearchSchema = addressSearchSchema.extend({
  restaurantIdOfAddedItem: z.string().min(1).optional(),
  vegOnly: z.boolean().optional()
});

const restaurantMenuSchema = userScopedSchema.extend({
  addressId: z.string().min(1),
  restaurantId: z.string().min(1),
  page: z.number().int().nonnegative().optional(),
  pageSize: z.number().int().positive().max(100).optional()
});

const foodCartItemSchema = z
  .object({
    itemId: z.string().min(1),
    quantity: z.number().int().positive().max(99),
    variations: z.unknown().optional(),
    variants: z.unknown().optional(),
    variantsV2: z.unknown().optional(),
    addons: z.unknown().optional()
  })
  .strict();

const addItemsSchema = userScopedSchema.extend({
  addressId: z.string().min(1),
  restaurantId: z.string().min(1),
  restaurantName: z.string().min(1).optional(),
  cartItems: z.array(foodCartItemSchema).min(1).max(50),
  currentRestaurantId: z.string().min(1).optional(),
  acknowledgeRestaurantSwitch: z.boolean().optional()
});

const applyCouponSchema = userScopedSchema.extend({
  addressId: z.string().min(1),
  code: z.string().min(1).max(80)
});

const prepareConfirmationSchema = userScopedSchema.extend({
  sessionId: z.string().min(1),
  addressId: z.string().min(1)
});

const placeOrderSchema = prepareConfirmationSchema.extend({
  actionId: z.string().min(1),
  snapshotHash: z.string().min(1)
});

const trackOrderSchema = userScopedSchema.extend({
  orderId: z.string().min(1).optional()
});

export function createFoodRouter({
  foodOrderingService,
  swiggyOAuthService
}: FoodRouterDependencies): Router {
  const router = Router();

  router.post("/food/addresses", async (request, response, next) => {
    try {
      const body = userScopedSchema.parse(request.body);
      const accessToken = await swiggyOAuthService.getRequiredAccessToken(body.userId);
      const result = await foodOrderingService.listAddresses({
        accessToken,
        correlationId: request.id ? String(request.id) : undefined
      });

      response.status(200).json({ result });
    } catch (error) {
      next(error);
    }
  });

  router.post("/food/restaurants/search", async (request, response, next) => {
    try {
      const body = addressSearchSchema.parse(request.body);
      const accessToken = await swiggyOAuthService.getRequiredAccessToken(body.userId);
      const result = await foodOrderingService.searchOpenRestaurants({
        accessToken,
        addressId: body.addressId,
        query: body.query,
        offset: body.offset,
        correlationId: request.id ? String(request.id) : undefined
      });

      response.status(200).json(result);
    } catch (error) {
      next(error);
    }
  });

  router.post("/food/menu/search", async (request, response, next) => {
    try {
      const body = menuSearchSchema.parse(request.body);
      const accessToken = await swiggyOAuthService.getRequiredAccessToken(body.userId);
      const result = await foodOrderingService.searchMenuForSelection({
        accessToken,
        addressId: body.addressId,
        query: body.query,
        restaurantIdOfAddedItem: body.restaurantIdOfAddedItem,
        vegOnly: body.vegOnly,
        offset: body.offset,
        correlationId: request.id ? String(request.id) : undefined
      });

      response.status(200).json({ result });
    } catch (error) {
      next(error);
    }
  });

  router.post("/food/menu/restaurant", async (request, response, next) => {
    try {
      const body = restaurantMenuSchema.parse(request.body);
      const accessToken = await swiggyOAuthService.getRequiredAccessToken(body.userId);
      const result = await foodOrderingService.getRestaurantMenuForSelection({
        accessToken,
        addressId: body.addressId,
        restaurantId: body.restaurantId,
        page: body.page,
        pageSize: body.pageSize,
        correlationId: request.id ? String(request.id) : undefined
      });

      response.status(200).json({ result });
    } catch (error) {
      next(error);
    }
  });

  router.post("/food/cart/items", async (request, response, next) => {
    try {
      const body = addItemsSchema.parse(request.body);
      const accessToken = await swiggyOAuthService.getRequiredAccessToken(body.userId);
      const result = await foodOrderingService.addItemsAndReviewCart({
        accessToken,
        addressId: body.addressId,
        restaurantId: body.restaurantId,
        restaurantName: body.restaurantName,
        cartItems: body.cartItems,
        currentRestaurantId: body.currentRestaurantId,
        acknowledgeRestaurantSwitch: body.acknowledgeRestaurantSwitch,
        correlationId: request.id ? String(request.id) : undefined
      });

      response.status(200).json(result);
    } catch (error) {
      next(error);
    }
  });

  router.post("/food/coupons", async (request, response, next) => {
    try {
      const body = userScopedSchema.parse(request.body);
      const accessToken = await swiggyOAuthService.getRequiredAccessToken(body.userId);
      const result = await foodOrderingService.fetchCoupons({
        accessToken,
        correlationId: request.id ? String(request.id) : undefined
      });

      response.status(200).json({ result });
    } catch (error) {
      next(error);
    }
  });

  router.post("/food/coupons/apply", async (request, response, next) => {
    try {
      const body = applyCouponSchema.parse(request.body);
      const accessToken = await swiggyOAuthService.getRequiredAccessToken(body.userId);
      const result = await foodOrderingService.applyCouponAndReviewCart({
        accessToken,
        addressId: body.addressId,
        code: body.code,
        correlationId: request.id ? String(request.id) : undefined
      });

      response.status(200).json(result);
    } catch (error) {
      next(error);
    }
  });

  router.post("/food/order/confirm", async (request, response, next) => {
    try {
      const body = prepareConfirmationSchema.parse(request.body);
      const accessToken = await swiggyOAuthService.getRequiredAccessToken(body.userId);
      const result = await foodOrderingService.prepareOrderConfirmation({
        accessToken,
        userId: createUserId(body.userId),
        sessionId: createSessionId(body.sessionId),
        addressId: body.addressId,
        correlationId: request.id ? String(request.id) : undefined
      });

      response.status(200).json({
        ...result,
        expiresAt: result.expiresAt.toISOString()
      });
    } catch (error) {
      next(error);
    }
  });

  router.post("/food/order/place", async (request, response, next) => {
    try {
      const body = placeOrderSchema.parse(request.body);
      const accessToken = await swiggyOAuthService.getRequiredAccessToken(body.userId);
      const result = await foodOrderingService.placeConfirmedOrder({
        accessToken,
        userId: createUserId(body.userId),
        sessionId: createSessionId(body.sessionId),
        actionId: createPendingActionId(body.actionId),
        addressId: body.addressId,
        snapshotHash: body.snapshotHash,
        correlationId: request.id ? String(request.id) : undefined
      });

      response.status(200).json(result);
    } catch (error) {
      next(error);
    }
  });

  router.post("/food/order/track", async (request, response, next) => {
    try {
      const body = trackOrderSchema.parse(request.body);
      const accessToken = await swiggyOAuthService.getRequiredAccessToken(body.userId);
      const result = await foodOrderingService.trackOrderStatus({
        accessToken,
        userId: createUserId(body.userId),
        orderId: body.orderId,
        correlationId: request.id ? String(request.id) : undefined
      });

      response.status(200).json({ result });
    } catch (error) {
      next(error);
    }
  });

  return router;
}
