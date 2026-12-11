import { toCategorySlug } from '@/App';
import { Product } from '@/components/products/productTypes';

export const isProductSoldOut = (product: Product): boolean => {
  return product.status === 'sold_out' || product.stock_quantity <= 0;
};

export const buildProductShareUrl = (
  product: Pick<Product, 'id' | 'category'>,
  origin: string
): string => {
  const slug = product.category ? toCategorySlug(product.category) : '';
  const basePath = slug ? `/${slug}` : '';
  return `${origin}${basePath}?p=${encodeURIComponent(String(product.id))}`;
};

export const shareProductLink = async (product: Product): Promise<void> => {
  if (typeof window === 'undefined') return;

  const shareUrl = buildProductShareUrl(product, window.location.origin);

  if (typeof navigator !== 'undefined' && navigator.share) {
    try {
      await navigator.share({
        title: product.name,
        text: product.description,
        url: shareUrl,
      });
      return;
    } catch {
      return;
    }
  }

  if (
    typeof navigator !== 'undefined' &&
    navigator.clipboard &&
    navigator.clipboard.writeText
  ) {
    try {
      await navigator.clipboard.writeText(shareUrl);
    } catch {
      return;
    }
  }
};
