import { api } from "./api";
import { Recipient, ApiResponse } from "@/types";

export const recipientService = {
  async getRecipients(): Promise<ApiResponse<Recipient[]>> {
    return api.get<Recipient[]>("/recipients");
  },

  async addRecipient(
    recipient: Omit<Recipient, "id">
  ): Promise<ApiResponse<Recipient>> {
    return api.post<Recipient>("/recipients", recipient);
  },

  async updateRecipient(
    id: string,
    updates: Partial<Recipient>
  ): Promise<ApiResponse<Recipient>> {
    return api.patch<Recipient>("/recipients", { id, ...updates });
  },

  async deleteRecipient(id: string): Promise<ApiResponse<boolean>> {
    return api.delete<boolean>(`/recipients?id=${encodeURIComponent(id)}`);
  },
};
