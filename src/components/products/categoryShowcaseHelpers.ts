import { toCategorySlug } from '@/App';
import { Product, ProductMediaItem } from '@/components/products/productTypes';

export const pickShowcaseMedia = (
  media: ProductMediaItem[] | undefined
): ProductMediaItem | undefined => {
  if (!Array.isArray(media) || media.length === 0) return undefined;
  return media.find((item) => item.media_type === 'image') || media[0];
};

export const getValidShowcaseDescription = (
  description: string | undefined
): string | null => {
  const trimmed = description?.trim() || '';
  if (!trimmed || trimmed.toLowerCase() === 'no description') {
    return null;
  }
  return trimmed;
};

export const buildCategoryExplorePath = (
  category: string,
  productId: Product['id']
): string => {
  const slug = toCategorySlug(category);
  return `/${slug}?p=${encodeURIComponent(String(productId))}`;
};
