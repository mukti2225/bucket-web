import { api } from "./api";
import { Order, ApiResponse } from "@/types";

export interface CreateOrderPayload {
  customerName: string;
  customerEmail?: string;
  customerPhone: string;
  recipient: Order["recipient"];
  delivery: Order["delivery"];
  messageCard?: Order["messageCard"];
  items: unknown[];
  subtotal: number;
  deliveryFee: number;
  total: number;
}

export const orderService = {
  async getOrders(): Promise<ApiResponse<Order[]>> {
    return api.get<Order[]>("/orders");
  },

  async getOrderByNumber(orderNumber: string): Promise<ApiResponse<Order | null>> {
    return api.get<Order>(`/orders/${encodeURIComponent(orderNumber)}`);
  },

  async createOrder(payload: CreateOrderPayload): Promise<ApiResponse<Order>> {
    return api.post<Order>("/orders", payload);
  },

  async confirmPayment(orderNumber: string): Promise<ApiResponse<Order>> {
    return api.post<Order>(
      `/orders/${encodeURIComponent(orderNumber)}/confirm-payment`
    );
  },

  async updateOrderStatus(
    orderNumber: string,
    status: Order["status"],
    qcData?: { qcPhotoUrl?: string; qcPhotoTimestamp?: string; qcNote?: string }
  ): Promise<ApiResponse<Order>> {
    return api.patch<Order>(`/orders/${encodeURIComponent(orderNumber)}`, {
      status,
      ...qcData,
    });
  },
};
