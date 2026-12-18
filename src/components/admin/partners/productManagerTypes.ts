export interface ProductMedia {
  media_url: string;
  sort_order: number;
}

export interface ProductItem {
  id: string;
  name: string;
  price: number;
  category: string | null;
  stock_quantity: number | null;
  status: string | null;
  image_url: string | null;
}

export interface ProductManagerProps {
  partnerId?: string;
  ambassadorId?: string;
  partnerName?: string;
  ambassadorName?: string;
  partnerSlug?: string;
  onBack?: () => void;
  onClose?: () => void;
  onSuccess?: () => void;
}
