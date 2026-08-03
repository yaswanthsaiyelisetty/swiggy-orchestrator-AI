import { Router } from "express";
import { z } from "zod";

import type { SwiggyOAuthService } from "../../application/authentication/index.js";
import type { InstamartOrderingService } from "../../application/instamart/index.js";
import {
  createPendingActionId,
  createSessionId,
  createUserId
} from "../../domain/users/identity.js";

export interface InstamartRouterDependencies {
  instamartOrderingService: InstamartOrderingService;
  swiggyOAuthService: SwiggyOAuthService;
}

const userScopedSchema = z.object({
  userId: z.string().min(1)
});

const createAddressSchema = userScopedSchema.extend({
  fullAddress: z.string().min(1),
  addressLine: z.string().min(1),
  addressLine2: z.string(),
  locality: z.string().min(1).optional(),
  city: z.string().min(1),
  postalCode: z.string().min(1),
  latitude: z.number(),
  longitude: z.number(),
  addressCategory: z.enum(["HOME", "WORK", "OFFICE", "FRIENDS_AND_FAMILY", "OTHER"]),
  addressTag: z.string().min(1).optional(),
  userName: z.string().min(1),
  userPhone: z.string().min(1),
  receiverName: z.string().min(1).optional(),
  receiverPhone: z.string().min(1).optional()
});

const deleteAddressSchema = userScopedSchema.extend({
  addressId: z.string().min(1),
  acknowledgeDeleteAddress: z.boolean().optional()
});

const productSearchSchema = userScopedSchema.extend({
  addressId: z.string().min(1),
  query: z.string().min(1).max(160),
  offset: z.number().int().nonnegative().optional()
});

const goToItemsSchema = userScopedSchema.extend({
  addressId: z.string().min(1),
  offset: z.number().int().nonnegative().optional()
});

const instamartCartItemSchema = z
  .object({
    spinId: z.string().min(1),
    quantity: z.number().int().positive().max(99),
    skuId: z.string().min(1).optional(),
    raw: z.unknown().optional()
  })
  .strict();

const updateCartSchema = userScopedSchema.extend({
  selectedAddressId: z.string().min(1),
  items: z.array(instamartCartItemSchema).min(1).max(100),
  currentAddressId: z.string().min(1).optional(),
  acknowledgeAddressSwitch: z.boolean().optional()
});

const clearCartSchema = userScopedSchema.extend({
  acknowledgeClearCart: z.boolean().optional()
});

const couponSchema = userScopedSchema.extend({
  addressId: z.string().min(1)
});

const applyCouponSchema = couponSchema.extend({
  couponCode: z.string().min(1).max(80)
});

const prepareCheckoutSchema = userScopedSchema.extend({
  sessionId: z.string().min(1),
  addressId: z.string().min(1)
});

const placeCheckoutSchema = prepareCheckoutSchema.extend({
  actionId: z.string().min(1),
  snapshotHash: z.string().min(1),
  lat: z.number().optional(),
  lng: z.number().optional()
});

const listOrdersSchema = userScopedSchema.extend({
  count: z.number().int().positive().max(50).optional(),
  orderType: z.string().min(1).optional(),
  activeOnly: z.boolean().optional()
});

const trackOrderSchema = userScopedSchema.extend({
  orderId: z.string().min(1),
  lat: z.number(),
  lng: z.number()
});

export function createInstamartRouter({
  instamartOrderingService,
  swiggyOAuthService
}: InstamartRouterDependencies): Router {
  const router = Router();

  router.post("/instamart/addresses", async (request, response, next) => {
    try {
      const body = userScopedSchema.parse(request.body);
      const accessToken = await swiggyOAuthService.getRequiredAccessToken(body.userId);
      const result = await instamartOrderingService.listAddresses({
        accessToken,
        correlationId: request.id ? String(request.id) : undefined
      });

      response.status(200).json({ result });
    } catch (error) {
      next(error);
    }
  });

  router.post("/instamart/addresses/create", async (request, response, next) => {
    try {
      const body = createAddressSchema.parse(request.body);
      const accessToken = await swiggyOAuthService.getRequiredAccessToken(body.userId);
      const result = await instamartOrderingService.createAddress({
        accessToken,
        fullAddress: body.fullAddress,
        addressLine: body.addressLine,
        addressLine2: body.addressLine2,
        locality: body.locality,
        city: body.city,
        postalCode: body.postalCode,
        latitude: body.latitude,
        longitude: body.longitude,
        addressCategory: body.addressCategory,
        addressTag: body.addressTag,
        userName: body.userName,
        userPhone: body.userPhone,
        receiverName: body.receiverName,
        receiverPhone: body.receiverPhone,
        correlationId: request.id ? String(request.id) : undefined
      });

      response.status(200).json({ result });
    } catch (error) {
      next(error);
    }
  });

  router.post("/instamart/addresses/delete", async (request, response, next) => {
    try {
      const body = deleteAddressSchema.parse(request.body);
      const accessToken = await swiggyOAuthService.getRequiredAccessToken(body.userId);
      const result = await instamartOrderingService.deleteAddressWithConsent({
        accessToken,
        addressId: body.addressId,
        acknowledgeDeleteAddress: body.acknowledgeDeleteAddress,
        correlationId: request.id ? String(request.id) : undefined
      });

      response.status(200).json({ result });
    } catch (error) {
      next(error);
    }
  });

  router.post("/instamart/products/search", async (request, response, next) => {
    try {
      const body = productSearchSchema.parse(request.body);
      const accessToken = await swiggyOAuthService.getRequiredAccessToken(body.userId);
      const result = await instamartOrderingService.searchProducts({
        accessToken,
        addressId: body.addressId,
        query: body.query,
        offset: body.offset,
        correlationId: request.id ? String(request.id) : undefined
      });

      response.status(200).json({ result });
    } catch (error) {
      next(error);
    }
  });

  router.post("/instamart/products/go-to", async (request, response, next) => {
    try {
      const body = goToItemsSchema.parse(request.body);
      const accessToken = await swiggyOAuthService.getRequiredAccessToken(body.userId);
      const result = await instamartOrderingService.listGoToItems({
        accessToken,
        addressId: body.addressId,
        offset: body.offset,
        correlationId: request.id ? String(request.id) : undefined
      });

      response.status(200).json({ result });
    } catch (error) {
      next(error);
    }
  });

  router.post("/instamart/cart/items", async (request, response, next) => {
    try {
      const body = updateCartSchema.parse(request.body);
      const accessToken = await swiggyOAuthService.getRequiredAccessToken(body.userId);
      const result = await instamartOrderingService.updateCartAndReview({
        accessToken,
        selectedAddressId: body.selectedAddressId,
        items: body.items,
        currentAddressId: body.currentAddressId,
        acknowledgeAddressSwitch: body.acknowledgeAddressSwitch,
        correlationId: request.id ? String(request.id) : undefined
      });

      response.status(200).json(result);
    } catch (error) {
      next(error);
    }
  });

  router.post("/instamart/cart/clear", async (request, response, next) => {
    try {
      const body = clearCartSchema.parse(request.body);
      const accessToken = await swiggyOAuthService.getRequiredAccessToken(body.userId);
      const result = await instamartOrderingService.clearCartAndReview({
        accessToken,
        acknowledgeClearCart: body.acknowledgeClearCart,
        correlationId: request.id ? String(request.id) : undefined
      });

      response.status(200).json(result);
    } catch (error) {
      next(error);
    }
  });

  router.post("/instamart/coupons", async (request, response, next) => {
    try {
      const body = couponSchema.parse(request.body);
      const accessToken = await swiggyOAuthService.getRequiredAccessToken(body.userId);
      const result = await instamartOrderingService.listCoupons({
        accessToken,
        addressId: body.addressId,
        correlationId: request.id ? String(request.id) : undefined
      });

      response.status(200).json({ result });
    } catch (error) {
      next(error);
    }
  });

  router.post("/instamart/coupons/apply", async (request, response, next) => {
    try {
      const body = applyCouponSchema.parse(request.body);
      const accessToken = await swiggyOAuthService.getRequiredAccessToken(body.userId);
      const result = await instamartOrderingService.applyCouponAndReviewCart({
        accessToken,
        addressId: body.addressId,
        couponCode: body.couponCode,
        correlationId: request.id ? String(request.id) : undefined
      });

      response.status(200).json(result);
    } catch (error) {
      next(error);
    }
  });

  router.post("/instamart/payment/options", async (request, response, next) => {
    try {
      const body = userScopedSchema.parse(request.body);
      const accessToken = await swiggyOAuthService.getRequiredAccessToken(body.userId);
      const result = await instamartOrderingService.getPaymentOptions({
        accessToken,
        correlationId: request.id ? String(request.id) : undefined
      });

      response.status(200).json({ result });
    } catch (error) {
      next(error);
    }
  });

  router.post("/instamart/checkout/confirm", async (request, response, next) => {
    try {
      const body = prepareCheckoutSchema.parse(request.body);
      const accessToken = await swiggyOAuthService.getRequiredAccessToken(body.userId);
      const result = await instamartOrderingService.prepareCheckoutConfirmation({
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

  router.post("/instamart/checkout/place", async (request, response, next) => {
    try {
      const body = placeCheckoutSchema.parse(request.body);
      const accessToken = await swiggyOAuthService.getRequiredAccessToken(body.userId);
      const result = await instamartOrderingService.placeConfirmedCheckout({
        accessToken,
        userId: createUserId(body.userId),
        sessionId: createSessionId(body.sessionId),
        actionId: createPendingActionId(body.actionId),
        addressId: body.addressId,
        snapshotHash: body.snapshotHash,
        lat: body.lat,
        lng: body.lng,
        correlationId: request.id ? String(request.id) : undefined
      });

      response.status(200).json(result);
    } catch (error) {
      next(error);
    }
  });

  router.post("/instamart/orders", async (request, response, next) => {
    try {
      const body = listOrdersSchema.parse(request.body);
      const accessToken = await swiggyOAuthService.getRequiredAccessToken(body.userId);
      const result = await instamartOrderingService.listOrders({
        accessToken,
        count: body.count,
        orderType: body.orderType,
        activeOnly: body.activeOnly,
        correlationId: request.id ? String(request.id) : undefined
      });

      response.status(200).json({ result });
    } catch (error) {
      next(error);
    }
  });

  router.post("/instamart/order/track", async (request, response, next) => {
    try {
      const body = trackOrderSchema.parse(request.body);
      const accessToken = await swiggyOAuthService.getRequiredAccessToken(body.userId);
      const result = await instamartOrderingService.trackOrderStatus({
        accessToken,
        userId: createUserId(body.userId),
        orderId: body.orderId,
        lat: body.lat,
        lng: body.lng,
        correlationId: request.id ? String(request.id) : undefined
      });

      response.status(200).json({ result });
    } catch (error) {
      next(error);
    }
  });

  return router;
}
