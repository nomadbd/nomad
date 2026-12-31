import React from 'react';
import { SizeChartData } from '@/components/products/productTypes';

export interface ProductVariant {
  id?: string;
  product_id?: string | number;
  size: string;
  color: string;
  sku: string;
  stock_quantity: number;
  price?: number | null;
  is_active?: boolean;
}

export interface Product {
  id: string | number;
  sku?: string | null;
  name: string;
  description: string;
  price: number;
  category: string;
  stock_quantity: number;
  status: 'active' | 'sold_out' | 'archived' | 'hidden' | string;
  sizes: string[];
  colors: string[];
  variants?: ProductVariant[];
  size_chart?: SizeChartData | Record<string, unknown> | null;
  created_at: string;
  product_media: { media_url: string; media_type: string; sort_order?: number }[];
  details?: Record<string, string> | null;
  image_url?: string;
}

export type Products = Product;

export interface AdminProductsProps {
  showAddModal?: boolean;
  setShowAddModal?: React.Dispatch<React.SetStateAction<boolean>> | ((value: boolean) => void);
  searchQuery?: string;
  onSearchChange?: (query: string) => void;
  isFilterOpen?: boolean;
  isSearchOpen?: boolean;
  dateFormat?: string;
  isAddOpen?: boolean;
  onToggleAdd?: () => void;
  onCloseAdd?: () => void;
  onEditingStateChange?: (isEditing: boolean) => void;
  closeEditSignal?: number;
}
