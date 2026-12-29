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
  archived_at?: string | null;
  retention_years?: number;
}

export type ProductVariantsById = Record<string, ProductVariantRecord[]>;

export type RetentionYearsOption = 10 | 20 | 30;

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

export const makeVariantPairKey = (size: string, color: string): string =>
  `${String(size || 'STD').trim().toUpperCase() || 'STD'}::${String(color || 'STD').trim().toUpperCase() || 'STD'}`;

export const buildVariantSku = (
  productId: string | number,
  size: string,
  color: string,
  baseSku?: string | null
): string => {
  const idPart = shortProductCode(productId);
  const prefix = baseSku ? sanitizeCode(baseSku, 'NMD', 8) : 'NMD';
  const sz = sanitizeCode(size || 'STD', 'STD', 4);
  const clr = sanitizeCode(color || 'STD', 'STD', 5);
  return `${prefix}-${idPart}-${sz}-${clr}`;
};

const computeExpiresAtIso = (retentionYears: number): string => {
  const safeYears = [10, 20, 30].includes(retentionYears) ? retentionYears : 20;
  const date = new Date();
  date.setFullYear(date.getFullYear() + safeYears);
  return date.toISOString();
};

export const fetchVariantsByProductIds = async (
  productIds: Array<string | number>
): Promise<ProductVariantsById> => {
  const result: ProductVariantsById = {};
  const ids = Array.from(new Set(productIds.filter(Boolean).map(String)));
  if (ids.length === 0) return result;

  const { data, error } = await supabase
    .from('product_variants')
    .select('id, product_id, size, color, sku, stock_quantity, is_active, archived_at, retention_years')
    .in('product_id', ids)
    .or('is_active.eq.true,is_active.is.null');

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
      is_active: row.is_active ?? true,
      archived_at: row.archived_at ?? null,
      retention_years: row.retention_years ?? 20,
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
  const normSizes = Array.from(new Set((sizes || []).map(s => s.trim()).filter(Boolean)));
  const normColors = Array.from(new Set((colors || []).map(c => c.trim().toUpperCase()).filter(Boolean)));
  const finalSizes = normSizes.length > 0 ? normSizes : ['STD'];
  const finalColors = normColors.length > 0 ? normColors : ['STD'];

  const combos: { size: string; color: string }[] = [];
  for (const size of finalSizes) {
    for (const color of finalColors) {
      combos.push({ size, color });
    }
  }

  const safeStock = Math.max(0, Number.isFinite(totalStock) ? totalStock : 0);
  const baseShare = Math.floor(safeStock / combos.length);
  let remainder = safeStock % combos.length;
  const activeExisting = (existingVariants || []).filter(v => v.is_active !== false);
  const hasExisting = activeExisting.length > 0;
  const usedSkus = new Set<string>();

  return combos.map((combo, idx) => {
    const pairKey = makeVariantPairKey(combo.size, combo.color);
    const existing = activeExisting.find(
      (v) => makeVariantPairKey(v.size || 'STD', v.color || 'STD') === pairKey
    );

    const overrideSku = overrides?.[pairKey]?.trim().toUpperCase();
    let sku = overrideSku || existing?.sku || buildVariantSku(productId, combo.size, combo.color, baseSku);

    if (usedSkus.has(sku)) {
      sku = `${sku}-${idx + 1}`;
    }
    usedSkus.add(sku);

    const allocatedStock = hasExisting
      ? Number(existing?.stock_quantity ?? 0)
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
      archived_at: null,
      retention_years: existing?.retention_years ?? 20,
    };
  });
};

export const syncProductVariants = async (
  productId: string | number,
  variants: ProductVariantRecord[],
  retentionYears: RetentionYearsOption = 20
): Promise<void> => {
  if (!productId || variants.length === 0) return;

  const payload = variants.map((v) => ({
    ...(v.id ? { id: v.id } : {}),
    product_id: productId,
    size: v.size,
    color: v.color,
    sku: v.sku.toUpperCase(),
    stock_quantity: Math.max(0, Number(v.stock_quantity ?? 0)),
    is_active: true,
    archived_at: null,
    retention_years: v.retention_years ?? retentionYears,
  }));

  const { error: upsertError } = await supabase
    .from('product_variants')
    .upsert(payload, { onConflict: 'product_id,size,color' });

  if (upsertError) {
    throw new Error(upsertError.message);
  }

  const { data: existingRows, error: fetchError } = await supabase
    .from('product_variants')
    .select('id, product_id, size, color, sku, stock_quantity, is_active, retention_years')
    .eq('product_id', productId);

  if (fetchError || !existingRows) return;

  const activeKeys = new Set(variants.map(v => makeVariantPairKey(v.size, v.color)));
  const staleRows = existingRows.filter(
    (row: any) =>
      row.is_active !== false &&
      !activeKeys.has(makeVariantPairKey(row.size, row.color))
  );

  if (staleRows.length === 0) return;

  const nowIso = new Date().toISOString();
  const archiveRows = staleRows.map((row: any) => {
    const years = [10, 20, 30].includes(Number(row.retention_years))
      ? Number(row.retention_years)
      : retentionYears;
    return {
      original_variant_id: row.id ?? null,
      product_id: String(productId),
      size: row.size || 'STD',
      color: row.color || 'STD',
      sku: String(row.sku || '').toUpperCase(),
      stock_quantity: Number(row.stock_quantity ?? 0),
      reason: 'variant_removed_on_edit',
      archived_at: nowIso,
      retention_years: years,
      expires_at: computeExpiresAtIso(years),
      snapshot: row,
    };
  });

  const { error: archiveError } = await supabase
    .from('product_variant_archives')
    .insert(archiveRows);

  if (archiveError) {
    throw new Error(archiveError.message);
  }

  const staleIds = staleRows.map((row: any) => row.id).filter(Boolean);
  if (staleIds.length > 0) {
    const { error: softArchiveError } = await supabase
      .from('product_variants')
      .update({
        is_active: false,
        archived_at: nowIso,
        stock_quantity: 0,
      })
      .in('id', staleIds);

    if (softArchiveError) {
      throw new Error(softArchiveError.message);
    }
  }
};

export const purgeExpiredVariantArchives = async (): Promise<number> => {
  const { data, error } = await supabase.rpc('purge_expired_variant_archives');
  if (error) {
    throw new Error(error.message);
  }
  return Number(data ?? 0);
};
