import { api } from "./api";
import { ApiResponse } from "@/types";

export interface CategoryItem {
  id: string;
  slug: string;
  name: string;
  description: string;
  count: number;
}

export const categoryService = {
  async getCategories(): Promise<ApiResponse<CategoryItem[]>> {
    return api.get<CategoryItem[]>("/categories");
  },

  async createCategory(payload: {
    name: string;
    description: string;
  }): Promise<ApiResponse<CategoryItem>> {
    return api.post<CategoryItem>("/categories", payload);
  },

  async updateCategory(
    id: string,
    payload: { name?: string; description?: string }
  ): Promise<ApiResponse<CategoryItem>> {
    return api.patch<CategoryItem>("/categories", { id, ...payload });
  },

  async deleteCategory(id: string): Promise<ApiResponse<boolean>> {
    return api.delete<boolean>(`/categories?id=${encodeURIComponent(id)}`);
  },
};
