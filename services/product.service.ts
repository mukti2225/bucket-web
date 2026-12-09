import { api } from "./api";
import { Product, ApiResponse } from "@/types";

export interface ProductQuery {
  category?: string;
  occasion?: string;
  search?: string;
}

export interface ProductInput {
  name: string;
  category: string;
  price: number;
  originalPrice?: number | null;
  badge?: string | null;
  shortDescription?: string;
  description?: string;
  flowerComposition?: string[];
  images?: string[];
  color?: string;
  colorName?: string;
  occasions?: string[];
  stock: number;
  isFreshGuarantee?: boolean;
  sameDayDelivery?: boolean;
}

export const productService = {
  async getProducts(params?: ProductQuery): Promise<ApiResponse<Product[]>> {
    const sp = new URLSearchParams();
    if (params?.category) sp.set("category", params.category);
    if (params?.occasion) sp.set("occasion", params.occasion);
    if (params?.search) sp.set("search", params.search);
    const qs = sp.toString();
    return api.get<Product[]>(`/products${qs ? `?${qs}` : ""}`);
  },

  async getProductBySlug(slug: string): Promise<ApiResponse<Product | null>> {
    return api.get<Product>(`/products/${encodeURIComponent(slug)}`);
  },

  async createProduct(payload: ProductInput): Promise<ApiResponse<Product>> {
    return api.post<Product>("/products", payload);
  },

  async updateProduct(
    id: string,
    payload: Partial<ProductInput>
  ): Promise<ApiResponse<Product>> {
    return api.patch<Product>("/products", { id, ...payload });
  },

  async deleteProduct(id: string): Promise<ApiResponse<boolean>> {
    return api.delete<boolean>(`/products?id=${encodeURIComponent(id)}`);
  },
};
