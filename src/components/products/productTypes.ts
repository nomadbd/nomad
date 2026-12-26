export interface ProductMediaItem {
  media_url: string;
  media_type: string;
}

export interface SizeChartRow {
  size: string;
  measurements: Record<string, string | number>;
}

export interface SizeChartData {
  unit?: 'in' | 'cm' | string;
  columns?: string[];
  rows?: SizeChartRow[];
  model_info?: string;
}

export interface Product {
  id: string | number;
  sku?: string | null;
  name: string;
  description: string;
  price: number;
  category: string;
  stock_quantity: number;
  status: 'active' | 'sold_out' | string;
  sizes: string[];
  colors: string[];
  size_chart?: SizeChartData | Record<string, unknown> | null;
  created_at: string;
  product_media: ProductMediaItem[];
  details?: Record<string, string> | null;
}

export interface ProductListProps {
  categorySlug?: string;
}
