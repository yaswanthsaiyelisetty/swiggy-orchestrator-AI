import type {
  ApplyFoodCouponInput,
  FoodGatewayInput,
  FoodMcpGateway,
  GetFoodCartInput,
  GetRestaurantMenuInput,
  PlaceFoodOrderInput,
  SearchFoodMenuInput,
  SearchFoodRestaurantsInput,
  TrackFoodOrderInput,
  UpdateFoodCartInput
} from "../../application/food/index.js";
import type { FoodMcpToolEnvelope } from "../../application/food/types.js";
import type { SwiggyMcpClient } from "./mcpClient.js";

export class SwiggyFoodMcpGateway implements FoodMcpGateway {
  private readonly client: SwiggyMcpClient;

  public constructor(client: SwiggyMcpClient) {
    this.client = client;
  }

  public async getAddresses(input: FoodGatewayInput): Promise<FoodMcpToolEnvelope> {
    return this.callFoodTool("get_addresses", {}, input);
  }

  public async searchRestaurants(input: SearchFoodRestaurantsInput): Promise<FoodMcpToolEnvelope> {
    const args = {
      addressId: input.addressId,
      query: input.query
    };

    if (input.offset !== undefined) {
      Object.assign(args, { offset: input.offset });
    }

    return this.callFoodTool("search_restaurants", args, input);
  }

  public async searchMenu(input: SearchFoodMenuInput): Promise<FoodMcpToolEnvelope> {
    const args = {
      addressId: input.addressId,
      query: input.query
    };

    if (input.restaurantIdOfAddedItem) {
      Object.assign(args, { restaurantIdOfAddedItem: input.restaurantIdOfAddedItem });
    }

    if (input.vegOnly !== undefined) {
      Object.assign(args, { vegFilter: input.vegOnly ? 1 : 0 });
    }

    if (input.offset !== undefined) {
      Object.assign(args, { offset: input.offset });
    }

    return this.callFoodTool("search_menu", args, input);
  }

  public async getRestaurantMenu(input: GetRestaurantMenuInput): Promise<FoodMcpToolEnvelope> {
    const args = {
      addressId: input.addressId,
      restaurantId: input.restaurantId
    };

    if (input.page !== undefined) {
      Object.assign(args, { page: input.page });
    }

    if (input.pageSize !== undefined) {
      Object.assign(args, { pageSize: input.pageSize });
    }

    return this.callFoodTool("get_restaurant_menu", args, input);
  }

  public async updateCart(input: UpdateFoodCartInput): Promise<FoodMcpToolEnvelope> {
    const args = {
      restaurantId: input.restaurantId,
      cartItems: input.cartItems,
      addressId: input.addressId
    };

    if (input.restaurantName) {
      Object.assign(args, { restaurantName: input.restaurantName });
    }

    return this.callFoodTool("update_food_cart", args, input);
  }

  public async getCart(input: GetFoodCartInput): Promise<FoodMcpToolEnvelope> {
    const args: Record<string, unknown> = {};

    if (input.addressId) {
      args.addressId = input.addressId;
    }

    if (input.restaurantName) {
      args.restaurantName = input.restaurantName;
    }

    return this.callFoodTool("get_food_cart", args, input);
  }

  public async fetchCoupons(input: FoodGatewayInput): Promise<FoodMcpToolEnvelope> {
    return this.callFoodTool("fetch_food_coupons", {}, input);
  }

  public async applyCoupon(input: ApplyFoodCouponInput): Promise<FoodMcpToolEnvelope> {
    return this.callFoodTool("apply_food_coupon", { code: input.code }, input);
  }

  public async placeOrder(input: PlaceFoodOrderInput): Promise<FoodMcpToolEnvelope> {
    return this.callFoodTool(
      "place_food_order",
      { paymentMethod: input.paymentMethod },
      input,
      input.confirmationAccepted
    );
  }

  public async getOrders(input: FoodGatewayInput): Promise<FoodMcpToolEnvelope> {
    return this.callFoodTool("get_food_orders", {}, input);
  }

  public async trackOrder(input: TrackFoodOrderInput): Promise<FoodMcpToolEnvelope> {
    const args: Record<string, unknown> = {};

    if (input.orderId) {
      args.orderId = input.orderId;
    }

    return this.callFoodTool("track_food_order", args, input);
  }

  private async callFoodTool(
    toolName: string,
    toolArguments: Record<string, unknown>,
    input: FoodGatewayInput,
    confirmationAccepted?: boolean
  ): Promise<FoodMcpToolEnvelope> {
    const result = await this.client.callTool({
      domain: "food",
      toolName,
      toolArguments,
      accessToken: input.accessToken,
      confirmationAccepted,
      correlationId: input.correlationId
    });

    return result.result as FoodMcpToolEnvelope;
  }
}
