import { api } from "./api";
import { Address, ApiResponse } from "@/types";

export const addressService = {
  async getAddresses(): Promise<ApiResponse<Address[]>> {
    return api.get<Address[]>("/addresses");
  },

  async addAddress(payload: Omit<Address, "id">): Promise<ApiResponse<Address>> {
    return api.post<Address>("/addresses", payload);
  },

  async updateAddress(
    id: string,
    updates: Partial<Address>
  ): Promise<ApiResponse<Address>> {
    return api.patch<Address>("/addresses", { id, ...updates });
  },

  async deleteAddress(id: string): Promise<ApiResponse<boolean>> {
    return api.delete<boolean>(`/addresses?id=${encodeURIComponent(id)}`);
  },
};
