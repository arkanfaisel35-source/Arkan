/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type MenuItemCategory = 'starter' | 'main' | 'dessert' | 'drink';

export interface MenuItem {
  id: string;
  name: string;
  price: number;
  category: MenuItemCategory;
  inStock: boolean;
  isVegan?: boolean;
  isSpicy?: boolean;
  isGlutenFree?: boolean;
  description?: string;
  popular?: boolean;
  image?: string; // Base64 data-URL or image URL
}

export type TableStatus = 'available' | 'occupied' | 'reserved' | 'billed';

export interface Table {
  id: string;
  number: number;
  seats: number;
  status: TableStatus;
  currentOrderId: string | null;
  shape: 'round' | 'square' | 'rectangle';
}

export type OrderItemStatus = 'cooking' | 'served';

export interface OrderItem {
  id: string;
  menuItemId: string;
  name: string;
  price: number;
  quantity: number;
  status: OrderItemStatus;
  timestamp: string;
  notes?: string;
}

export interface Order {
  id: string;
  tableId: string;
  items: OrderItem[];
  subtotal: number;
  tax: number;
  tip: number;
  total: number;
  status: 'active' | 'completed';
  createdAt: string;
  settledAt?: string;
  paymentMethod?: 'cash' | 'card' | 'mobile';
}

export interface Transaction {
  id: string;
  tableNumber: number;
  subtotal: number;
  tax: number;
  tip: number;
  total: number;
  paymentMethod: 'cash' | 'card' | 'mobile';
  timestamp: string;
  itemsSummary: string;
}

export interface SalesAnalytics {
  totalRevenue: number;
  occupancyRate: number; // percentage
  averageOrderValue: number;
  totalOrdersCount: number;
}

export function formatPrice(price: number, currency: string = '$'): string {
  if (currency === 'د.ع') {
    // Scale by 1500 to convert USD-like prices to Iraqi Dinar if they are small (<= 1000)
    const scaleFactor = price <= 1000 ? 1500 : 1;
    const scaledPrice = price * scaleFactor;
    // Round to the nearest 250 IQD (standard in Iraqi transactions)
    const roundedPrice = Math.round(scaledPrice / 250) * 250;
    return `${roundedPrice.toLocaleString('en-US')} د.ع`;
  }
  if (currency === 'ر.س') {
    // Scale by 3.75 to convert USD-like prices to Saudi Riyal if small
    const scaleFactor = price <= 1000 ? 3.75 : 1;
    const scaledPrice = price * scaleFactor;
    return `${scaledPrice.toFixed(2)} ر.س`;
  }
  if (currency === 'د.أ') {
    // Scale by 0.71 to convert USD-like prices to Jordanian Dinar if small
    const scaleFactor = price <= 1000 ? 0.71 : 1;
    const scaledPrice = price * scaleFactor;
    return `${scaledPrice.toFixed(3)} د.أ`;
  }
  if (currency === 'ر.ي') {
    // Scale by 250 to convert USD-like prices to Yemeni Rial if small
    const scaleFactor = price <= 1000 ? 250 : 1;
    const scaledPrice = price * scaleFactor;
    return `${Math.round(scaledPrice).toLocaleString('en-US')} ر.ي`;
  }
  return `$${price.toFixed(2)}`;
}

