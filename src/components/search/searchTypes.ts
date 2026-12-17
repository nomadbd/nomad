import { Product } from '@/components/products/productTypes';

export interface SearchOverlayProps {
  isOpen: boolean;
  onClose: () => void;
  searchQuery: string;
}

export interface SearchMediaItem {
  media_url: string;
  media_type?: string;
}

export interface SearchProduct {
  id: string;
  name: string;
  description: string | null;
  price: number;
  category: string | null;
  stock_quantity: number;
  status: string;
  sizes: string[] | null;
  colors: string[] | null;
  created_at: string;
  product_media?: SearchMediaItem[] | null;
  details?: Record<string, string> | null;
}

export const toSearchProduct = (raw: {
  id: string | number;
  name?: string | null;
  description?: string | null;
  price?: number | string | null;
  category?: string | null;
  stock_quantity?: number | string | null;
  status?: string | null;
  sizes?: string[] | null;
  colors?: string[] | null;
  created_at?: string | null;
  product_media?: { media_url?: string | null; media_type?: string | null }[] | null;
  details?: Record<string, string> | null;
}): SearchProduct => ({
  id: String(raw.id),
  name: typeof raw.name === 'string' ? raw.name : '',
  description: typeof raw.description === 'string' ? raw.description : null,
  price: Number(raw.price) || 0,
  category: typeof raw.category === 'string' ? raw.category : null,
  stock_quantity: Number(raw.stock_quantity) || 0,
  status: typeof raw.status === 'string' && raw.status ? raw.status : 'active',
  sizes: Array.isArray(raw.sizes) ? raw.sizes.map(String) : null,
  colors: Array.isArray(raw.colors) ? raw.colors.map(String) : null,
  created_at: typeof raw.created_at === 'string' ? raw.created_at : '',
  product_media: Array.isArray(raw.product_media)
    ? raw.product_media
        .filter((item): item is { media_url: string; media_type?: string | null } =>
          Boolean(item && typeof item.media_url === 'string' && item.media_url.trim())
        )
        .map((item) => ({
          media_url: item.media_url,
          media_type: typeof item.media_type === 'string' ? item.media_type : 'image',
        }))
    : [],
  details:
    raw.details && typeof raw.details === 'object' && !Array.isArray(raw.details)
      ? raw.details
      : null,
});

export const toCardProduct = (item: SearchProduct): Product => ({
  id: item.id,
  name: item.name,
  description: item.description ?? '',
  price: item.price,
  category: item.category ?? '',
  stock_quantity: item.stock_quantity,
  status: item.status,
  sizes: item.sizes ?? [],
  colors: item.colors ?? [],
  created_at: item.created_at,
  product_media: (item.product_media ?? []).map((media) => ({
    media_url: media.media_url,
    media_type: media.media_type ?? 'image',
  })),
  details: item.details ?? null,
});
