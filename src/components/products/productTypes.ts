export interface ProductMediaItem {
  media_url: string;
  media_type: string;
}

export interface Product {
  id: string | number;
  name: string;
  description: string;
  price: number;
  category: string;
  stock_quantity: number;
  status: 'active' | 'sold_out' | string;
  sizes: string[];
  colors: string[];
  created_at: string;
  product_media: ProductMediaItem[];
  details?: Record<string, string> | null;
}

export interface ProductListProps {
  categorySlug?: string;
}
