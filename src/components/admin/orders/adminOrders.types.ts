export interface SupabaseProductMedia {
  media_url: string;
}

export interface SupabaseProduct {
  name: string;
  product_media: SupabaseProductMedia[];
}

export interface SupabaseProductUnitRef {
  id: string;
  sku: string;
  status: string;
  order_id: string | null;
  order_item_id: string | null;
  reserved_at: string | null;
  sold_at: string | null;
}

export interface SupabaseOrderItem {
  id: string;
  product_id: string | null;
  variant_id?: string | null;
  unit_id?: string | null;
  sku?: string | null;
  quantity: number;
  size: string | null;
  color: string | null;
  price_at_purchase: number;
  product_name?: string | null;
  product_image?: string | null;
  product_image_url?: string | null;
  products?: SupabaseProduct | null;
  product_units?: SupabaseProductUnitRef | SupabaseProductUnitRef[] | null;
}

export interface SupabaseOrderResponse {
  id: string;
  created_at: string;
  total_amount: number;
  status: string;
  customer_name?: string | null;
  customer_phone?: string | null;
  customer_email?: string | null;
  shipping_address?: string | null;
  delivery_charge?: number | null;
  vat_amount?: number | null;
  payment_status?: string | null;
  courier_name?: string | null;
  tracking_id?: string | null;
  admin_notes?: string | null;
  customer_notes?: string | null;
  return_reason?: string | null;
  return_status?: string | null;
  partner_slug?: string | null;
  partner_discount_percent?: number | null;
  order_items: SupabaseOrderItem[];
}

export interface AdminOrdersProps {
  isSearchOpen?: boolean;
  isFilterOpen?: boolean;
  onToggleSearch?: () => void;
  onToggleFilter?: () => void;
  searchQuery?: string;
  onSearchChange?: (query: string) => void;
}
