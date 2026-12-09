import { api } from "./api";
import { ApiResponse } from "@/types";

export interface AdminCustomer {
  id: string;
  name: string;
  email: string;
  phone: string;
  ordersCount: number;
  totalSpend: number;
  lastOrder: string | null;
}

export interface AdminDashboardData {
  totalOrders: number;
  totalRevenue: number;
  pendingOrders: number;
  lowStockCount: number;
  productsCount: number;
  customersCount: number;
  recentOrders: {
    id: string;
    orderNumber: string;
    customerName: string;
    status: string;
    total: number;
    createdAt: string;
  }[];
}

export const adminService = {
  async getCustomers(): Promise<ApiResponse<AdminCustomer[]>> {
    return api.get<AdminCustomer[]>("/admin/customers");
  },

  async getDashboard(): Promise<ApiResponse<AdminDashboardData>> {
    return api.get<AdminDashboardData>("/admin/dashboard");
  },
};
