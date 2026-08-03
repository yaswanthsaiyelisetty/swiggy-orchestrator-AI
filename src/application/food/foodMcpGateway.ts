import type { FoodCartItemInput, FoodMcpToolEnvelope } from "./types.js";

export interface FoodGatewayInput {
  accessToken: string;
  correlationId?: string | undefined;
}

export interface SearchFoodRestaurantsInput extends FoodGatewayInput {
  addressId: string;
  query: string;
  offset?: number | undefined;
}

export interface SearchFoodMenuInput extends FoodGatewayInput {
  addressId: string;
  query: string;
  restaurantIdOfAddedItem?: string | undefined;
  vegOnly?: boolean | undefined;
  offset?: number | undefined;
}

export interface GetRestaurantMenuInput extends FoodGatewayInput {
  addressId: string;
  restaurantId: string;
  page?: number | undefined;
  pageSize?: number | undefined;
}

export interface UpdateFoodCartInput extends FoodGatewayInput {
  restaurantId: string;
  cartItems: readonly FoodCartItemInput[];
  addressId: string;
  restaurantName?: string | undefined;
}

export interface GetFoodCartInput extends FoodGatewayInput {
  addressId?: string | undefined;
  restaurantName?: string | undefined;
}

export interface ApplyFoodCouponInput extends FoodGatewayInput {
  code: string;
}

export interface PlaceFoodOrderInput extends FoodGatewayInput {
  paymentMethod: "COD";
  confirmationAccepted: true;
}

export interface TrackFoodOrderInput extends FoodGatewayInput {
  orderId?: string | undefined;
}

export interface FoodMcpGateway {
  getAddresses(input: FoodGatewayInput): Promise<FoodMcpToolEnvelope>;
  searchRestaurants(input: SearchFoodRestaurantsInput): Promise<FoodMcpToolEnvelope>;
  searchMenu(input: SearchFoodMenuInput): Promise<FoodMcpToolEnvelope>;
  getRestaurantMenu(input: GetRestaurantMenuInput): Promise<FoodMcpToolEnvelope>;
  updateCart(input: UpdateFoodCartInput): Promise<FoodMcpToolEnvelope>;
  getCart(input: GetFoodCartInput): Promise<FoodMcpToolEnvelope>;
  fetchCoupons(input: FoodGatewayInput): Promise<FoodMcpToolEnvelope>;
  applyCoupon(input: ApplyFoodCouponInput): Promise<FoodMcpToolEnvelope>;
  placeOrder(input: PlaceFoodOrderInput): Promise<FoodMcpToolEnvelope>;
  getOrders(input: FoodGatewayInput): Promise<FoodMcpToolEnvelope>;
  trackOrder(input: TrackFoodOrderInput): Promise<FoodMcpToolEnvelope>;
}
