import { api } from "./api";
import { ApiResponse } from "@/types";

export interface StoreSettings {
  storeName: string;
  cutoffTime: string;
  deliveryFee: number;
  announcement: string;
}

export const settingsService = {
  async getSettings(): Promise<ApiResponse<StoreSettings>> {
    return api.get<StoreSettings>("/settings");
  },

  async updateSettings(payload: StoreSettings): Promise<ApiResponse<StoreSettings>> {
    return api.patch<StoreSettings>("/settings", payload);
  },
};
