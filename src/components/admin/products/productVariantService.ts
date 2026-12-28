import { supabase } from '@/supabaseClient';

export interface ProductVariantRecord {
  id?: string;
  product_id: string | number;
  size: string;
  color: string;
  sku: string;
  stock_quantity: number;
  price?: number | null;
  is_active?: boolean;
}

export type ProductVariantsById = Record<string, ProductVariantRecord[]>;

const sanitizeCode = (value: string, fallback: string, maxLen = 6): string => {
  const cleaned = String(value || '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, maxLen);
  return cleaned || fallback;
};

const shortProductCode = (productId: string | number): string => {
  const raw = String(productId || '').replace(/[^A-Za-z0-9]/g, '').toUpperCase();
  return (raw.slice(-6) || 'PRD').padStart(3, '0');
};

export const buildVariantSku = (
  productId: string | number,
  size: string,
  color: string,
  baseSku?: string | null
): string => {
  const prefix = baseSku
    ? sanitizeCode(baseSku, 'NMD', 10)
    : `NMD-${shortProductCode(productId)}`;
  const sz = sanitizeCode(size || 'STD', 'STD', 4);
  const clr = sanitizeCode(color || 'STD', 'STD', 5);
  return `${prefix}-${sz}-${clr}`;
};

export const fetchVariantsByProductIds = async (
  productIds: Array<string | number>
): Promise<ProductVariantsById> => {
  const result: ProductVariantsById = {};
  const ids = Array.from(new Set(productIds.filter(Boolean).map(String)));
  if (ids.length === 0) return result;

  const { data, error } = await supabase
    .from('product_variants')
    .select('id, product_id, size, color, sku, stock_quantity, price, is_active')
    .in('product_id', ids);

  if (error || !data) return result;

  for (const row of data as ProductVariantRecord[]) {
    const key = String(row.product_id);
    if (!result[key]) result[key] = [];
    result[key].push({
      id: row.id,
      product_id: row.product_id,
      size: row.size || 'STD',
      color: row.color || 'STD',
      sku: String(row.sku || '').toUpperCase(),
      stock_quantity: Number(row.stock_quantity ?? 0),
      price: row.price ?? null,
      is_active: row.is_active ?? true,
    });
  }

  return result;
};

export const buildVariantMatrix = (
  productId: string | number,
  sizes: string[],
  colors: string[],
  totalStock: number,
  price: number,
  baseSku?: string | null,
  overrides?: Record<string, string>,
  existingVariants?: ProductVariantRecord[]
): ProductVariantRecord[] => {
  const normSizes = sizes.length > 0 ? sizes : ['STD'];
  const normColors = colors.length > 0 ? colors : ['STD'];
  const combos: { size: string; color: string }[] = [];

  for (const size of normSizes) {
    for (const color of normColors) {
      combos.push({ size: size.trim() || 'STD', color: color.trim().toUpperCase() || 'STD' });
    }
  }

  const baseShare = Math.floor(Math.max(0, totalStock) / combos.length);
  let remainder = Math.max(0, totalStock) % combos.length;

  return combos.map((combo) => {
    const pairKey = `${combo.size.toUpperCase()}::${combo.color.toUpperCase()}`;
    const existing = existingVariants?.find(
      (v) =>
        String(v.size || 'STD').toUpperCase() === combo.size.toUpperCase() &&
        String(v.color || 'STD').toUpperCase() === combo.color.toUpperCase()
    );

    const overrideSku = overrides?.[pairKey]?.trim().toUpperCase();
    const sku = overrideSku || existing?.sku || buildVariantSku(productId, combo.size, combo.color, baseSku);

    const allocatedStock =
      existingVariants && existingVariants.length > 0
        ? existing?.stock_quantity ?? 0
        : baseShare + (remainder-- > 0 ? 1 : 0);

    return {
      id: existing?.id,
      product_id: productId,
      size: combo.size,
      color: combo.color,
      sku,
      stock_quantity: allocatedStock,
      price,
      is_active: true,
    };
  });
};

export const syncProductVariants = async (
  productId: string | number,
  variants: ProductVariantRecord[]
): Promise<void> => {
  if (!productId || variants.length === 0) return;

  const payload = variants.map((v) => ({
    ...(v.id ? { id: v.id } : {}),
    product_id: productId,
    size: v.size,
    color: v.color,
    sku: v.sku.toUpperCase(),
    stock_quantity: Math.max(0, Number(v.stock_quantity ?? 0)),
    price: v.price ?? null,
    is_active: v.is_active ?? true,
  }));

  const { error } = await supabase
    .from('product_variants')
    .upsert(payload, { onConflict: 'product_id,size,color' });

  if (error) {
    console.warn('product_variants sync skipped/fallback:', error.message);
  }
};
