import type {
  ApplyInstamartCouponInput,
  CheckoutInstamartInput,
  CreateInstamartAddressInput,
  DeleteInstamartAddressInput,
  InstamartGatewayInput,
  InstamartMcpGateway,
  ListInstamartCouponsInput,
  ListInstamartGoToItemsInput,
  ListInstamartOrdersInput,
  SearchInstamartProductsInput,
  TrackInstamartOrderInput,
  UpdateInstamartCartInput
} from "../../application/instamart/index.js";
import type { InstamartMcpToolEnvelope } from "../../application/instamart/types.js";
import type { SwiggyMcpClient } from "./mcpClient.js";

export class SwiggyInstamartMcpGateway implements InstamartMcpGateway {
  private readonly client: SwiggyMcpClient;

  public constructor(client: SwiggyMcpClient) {
    this.client = client;
  }

  public async getAddresses(input: InstamartGatewayInput): Promise<InstamartMcpToolEnvelope> {
    return this.callInstamartTool("get_addresses", {}, input);
  }

  public async createAddress(
    input: CreateInstamartAddressInput
  ): Promise<InstamartMcpToolEnvelope> {
    const args = {
      fullAddress: input.fullAddress,
      addressLine: input.addressLine,
      addressLine2: input.addressLine2,
      city: input.city,
      postalCode: input.postalCode,
      latitude: input.latitude,
      longitude: input.longitude,
      addressCategory: input.addressCategory,
      userName: input.userName,
      userPhone: input.userPhone
    };

    for (const key of ["locality", "addressTag", "receiverName", "receiverPhone"] as const) {
      if (input[key] !== undefined) {
        Object.assign(args, { [key]: input[key] });
      }
    }

    return this.callInstamartTool("create_address", args, input);
  }

  public async deleteAddress(
    input: DeleteInstamartAddressInput
  ): Promise<InstamartMcpToolEnvelope> {
    return this.callInstamartTool("delete_address", { addressId: input.addressId }, input);
  }

  public async searchProducts(
    input: SearchInstamartProductsInput
  ): Promise<InstamartMcpToolEnvelope> {
    const args = {
      addressId: input.addressId,
      query: input.query
    };

    if (input.offset !== undefined) {
      Object.assign(args, { offset: input.offset });
    }

    return this.callInstamartTool("search_products", args, input);
  }

  public async listGoToItems(
    input: ListInstamartGoToItemsInput
  ): Promise<InstamartMcpToolEnvelope> {
    const args = {
      addressId: input.addressId
    };

    if (input.offset !== undefined) {
      Object.assign(args, { offset: input.offset });
    }

    return this.callInstamartTool("your_go_to_items", args, input);
  }

  public async updateCart(input: UpdateInstamartCartInput): Promise<InstamartMcpToolEnvelope> {
    return this.callInstamartTool(
      "update_cart",
      {
        selectedAddressId: input.selectedAddressId,
        items: input.items
      },
      input
    );
  }

  public async getCart(input: InstamartGatewayInput): Promise<InstamartMcpToolEnvelope> {
    return this.callInstamartTool("get_cart", {}, input);
  }

  public async clearCart(input: InstamartGatewayInput): Promise<InstamartMcpToolEnvelope> {
    return this.callInstamartTool("clear_cart", {}, input);
  }

  public async listCoupons(input: ListInstamartCouponsInput): Promise<InstamartMcpToolEnvelope> {
    return this.callInstamartTool("list_coupons", { addressId: input.addressId }, input);
  }

  public async applyCoupon(input: ApplyInstamartCouponInput): Promise<InstamartMcpToolEnvelope> {
    return this.callInstamartTool(
      "apply_coupon",
      {
        addressId: input.addressId,
        couponCode: input.couponCode
      },
      input
    );
  }

  public async getPaymentOptions(input: InstamartGatewayInput): Promise<InstamartMcpToolEnvelope> {
    return this.callInstamartTool("get_payment_options", {}, input);
  }

  public async checkout(input: CheckoutInstamartInput): Promise<InstamartMcpToolEnvelope> {
    return this.callInstamartTool(
      "checkout",
      {
        addressId: input.addressId,
        paymentMethod: input.paymentMethod
      },
      input,
      input.confirmationAccepted
    );
  }

  public async getOrders(input: ListInstamartOrdersInput): Promise<InstamartMcpToolEnvelope> {
    const args: Record<string, unknown> = {};

    if (input.count !== undefined) {
      args.count = input.count;
    }

    if (input.orderType !== undefined) {
      args.orderType = input.orderType;
    }

    if (input.activeOnly !== undefined) {
      args.activeOnly = input.activeOnly;
    }

    return this.callInstamartTool("get_orders", args, input);
  }

  public async trackOrder(input: TrackInstamartOrderInput): Promise<InstamartMcpToolEnvelope> {
    return this.callInstamartTool(
      "track_order",
      {
        orderId: input.orderId,
        lat: input.lat,
        lng: input.lng
      },
      input
    );
  }

  private async callInstamartTool(
    toolName: string,
    toolArguments: Record<string, unknown>,
    input: InstamartGatewayInput,
    confirmationAccepted?: boolean
  ): Promise<InstamartMcpToolEnvelope> {
    const result = await this.client.callTool({
      domain: "instamart",
      toolName,
      toolArguments,
      accessToken: input.accessToken,
      confirmationAccepted,
      correlationId: input.correlationId
    });

    return result.result as InstamartMcpToolEnvelope;
  }
}
