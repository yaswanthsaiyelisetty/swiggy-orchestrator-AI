import type {
  InstamartCartItemInput,
  InstamartCreateAddressInputShape,
  InstamartMcpToolEnvelope
} from "./types.js";

export interface InstamartGatewayInput {
  accessToken: string;
  correlationId?: string | undefined;
}

export interface CreateInstamartAddressInput
  extends InstamartGatewayInput, InstamartCreateAddressInputShape {}

export interface DeleteInstamartAddressInput extends InstamartGatewayInput {
  addressId: string;
}

export interface SearchInstamartProductsInput extends InstamartGatewayInput {
  addressId: string;
  query: string;
  offset?: number | undefined;
}

export interface ListInstamartGoToItemsInput extends InstamartGatewayInput {
  addressId: string;
  offset?: number | undefined;
}

export interface UpdateInstamartCartInput extends InstamartGatewayInput {
  selectedAddressId: string;
  items: readonly InstamartCartItemInput[];
}

export interface GetInstamartCartInput extends InstamartGatewayInput {}

export interface ListInstamartCouponsInput extends InstamartGatewayInput {
  addressId: string;
}

export interface ApplyInstamartCouponInput extends InstamartGatewayInput {
  addressId: string;
  couponCode: string;
}

export interface CheckoutInstamartInput extends InstamartGatewayInput {
  addressId: string;
  paymentMethod: "Cash";
  confirmationAccepted: true;
}

export interface ListInstamartOrdersInput extends InstamartGatewayInput {
  count?: number | undefined;
  orderType?: string | undefined;
  activeOnly?: boolean | undefined;
}

export interface TrackInstamartOrderInput extends InstamartGatewayInput {
  orderId: string;
  lat: number;
  lng: number;
}

export interface InstamartMcpGateway {
  getAddresses(input: InstamartGatewayInput): Promise<InstamartMcpToolEnvelope>;
  createAddress(input: CreateInstamartAddressInput): Promise<InstamartMcpToolEnvelope>;
  deleteAddress(input: DeleteInstamartAddressInput): Promise<InstamartMcpToolEnvelope>;
  searchProducts(input: SearchInstamartProductsInput): Promise<InstamartMcpToolEnvelope>;
  listGoToItems(input: ListInstamartGoToItemsInput): Promise<InstamartMcpToolEnvelope>;
  updateCart(input: UpdateInstamartCartInput): Promise<InstamartMcpToolEnvelope>;
  getCart(input: GetInstamartCartInput): Promise<InstamartMcpToolEnvelope>;
  clearCart(input: InstamartGatewayInput): Promise<InstamartMcpToolEnvelope>;
  listCoupons(input: ListInstamartCouponsInput): Promise<InstamartMcpToolEnvelope>;
  applyCoupon(input: ApplyInstamartCouponInput): Promise<InstamartMcpToolEnvelope>;
  getPaymentOptions(input: InstamartGatewayInput): Promise<InstamartMcpToolEnvelope>;
  checkout(input: CheckoutInstamartInput): Promise<InstamartMcpToolEnvelope>;
  getOrders(input: ListInstamartOrdersInput): Promise<InstamartMcpToolEnvelope>;
  trackOrder(input: TrackInstamartOrderInput): Promise<InstamartMcpToolEnvelope>;
}
