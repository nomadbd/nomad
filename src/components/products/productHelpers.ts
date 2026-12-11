import { supabase } from '@/supabaseClient';
import { toCategorySlug } from '@/App';
import { Product } from '@/components/products/productTypes';

export interface CatalogFetchResult {
  products: Product[];
  categories: string[];
}

export const fetchCatalogProducts = async (): Promise<CatalogFetchResult> => {
  const { data, error } = await supabase
    .from('products')
    .select(`
      *,
      product_media (
        media_url,
        media_type
      )
    `)
    .in('status', ['active', 'sold_out'])
    .order('created_at', { ascending: false });

  if (error) {
    throw error;
  }

  const rawList = Array.isArray(data) ? data : [];
  const shuffledProducts = [...rawList].sort(() => Math.random() - 0.5);

  const uniqueCategories = Array.from(
    new Set(
      shuffledProducts
        .map((item) => item.category)
        .filter((cat): cat is string => Boolean(cat))
    )
  ).sort(() => Math.random() - 0.5);

  return {
    products: shuffledProducts as Product[],
    categories: uniqueCategories,
  };
};

export const resolveActiveCategorySlug = (
  categorySlug?: string,
  categoryName?: string
): string | undefined => {
  if (categorySlug) return toCategorySlug(categorySlug);
  if (categoryName) return toCategorySlug(decodeURIComponent(categoryName));
  return undefined;
};

export const getProductsByCategory = (
  products: Product[],
  category: string,
  pinnedProductId?: string | null
): Product[] => {
  const matched = products.filter(
    (item) =>
      item.category && toCategorySlug(item.category) === toCategorySlug(category)
  );

  if (!pinnedProductId) return matched;

  return [
    ...matched.filter((item) => String(item.id) === pinnedProductId),
    ...matched.filter((item) => String(item.id) !== pinnedProductId),
  ];
};
