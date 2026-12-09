import { api } from "./api";
import { ApiResponse } from "@/types";

export interface InventoryItem {
  id: string;
  name: string;
  type: string;
  currentStock: number;
  minStock: number;
  unit: string;
  status: "Aman" | "Menipis";
}

export const inventoryService = {
  async getInventory(): Promise<ApiResponse<InventoryItem[]>> {
    return api.get<InventoryItem[]>("/inventory");
  },

  async createInventoryItem(payload: {
    name: string;
    type: string;
    currentStock: number;
    minStock: number;
    unit: string;
  }): Promise<ApiResponse<InventoryItem>> {
    return api.post<InventoryItem>("/inventory", payload);
  },

  async updateInventoryItem(
    id: string,
    payload: Partial<Omit<InventoryItem, "id" | "status">>
  ): Promise<ApiResponse<InventoryItem>> {
    return api.patch<InventoryItem>("/inventory", { id, ...payload });
  },

  async deleteInventoryItem(id: string): Promise<ApiResponse<boolean>> {
    return api.delete<boolean>(`/inventory?id=${encodeURIComponent(id)}`);
  },
};
