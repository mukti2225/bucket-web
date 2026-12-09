import { api } from "./api";
import { ImportantDate, ApiResponse } from "@/types";

export const reminderService = {
  async getImportantDates(): Promise<ApiResponse<ImportantDate[]>> {
    return api.get<ImportantDate[]>("/reminders");
  },

  async addImportantDate(
    item: Omit<ImportantDate, "id">
  ): Promise<ApiResponse<ImportantDate>> {
    return api.post<ImportantDate>("/reminders", item);
  },

  async deleteImportantDate(id: string): Promise<ApiResponse<boolean>> {
    return api.delete<boolean>(`/reminders?id=${encodeURIComponent(id)}`);
  },
};
