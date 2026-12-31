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

export interface PurgeArchivesResult {
  deleted_archives: number;
  revoked_passports: number;
  executed_at: string;
}

const LUXURY_SKU_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export const generateRandomLuxurySku = (length = 9): string => {
  let out = '';
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const bytes = new Uint32Array(length);
    crypto.getRandomValues(bytes);
    for (let i = 0; i < length; i++) {
      out += LUXURY_SKU_ALPHABET[bytes[i] % LUXURY_SKU_ALPHABET.length];
    }
    return out;
  }
  for (let i = 0; i < length; i++) {
    out += LUXURY_SKU_ALPHABET[Math.floor(Math.random() * LUXURY_SKU_ALPHABET.length)];
  }
  return out;
};

export const makeVariantPairKey = (size: string, color: string): string =>
  `${String(size || 'STD').trim().toUpperCase() || 'STD'}::${String(color || 'STD').trim().toUpperCase() || 'STD'}`;

export const buildVariantSku = (
  _productId?: string | number,
  _size?: string,
  _color?: string,
  baseSku?: string | null
): string => {
  const cleanedBase = String(baseSku || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (cleanedBase.length === 9 && !cleanedBase.startsWith('NOMAD') && !cleanedBase.startsWith('NMD')) {
    return cleanedBase;
  }
  return generateRandomLuxurySku(9);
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
  const normSizes = Array.from(new Set((sizes || []).map((s) => s.trim()).filter(Boolean)));
  const normColors = Array.from(new Set((colors || []).map((c) => c.trim().toUpperCase()).filter(Boolean)));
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
  const activeExisting = (existingVariants || []).filter((v) => v.is_active !== false);
  const hasExisting = activeExisting.length > 0;
  const usedSkus = new Set<string>();

  return combos.map((combo) => {
    const pairKey = makeVariantPairKey(combo.size, combo.color);
    const existing = activeExisting.find(
      (v) => makeVariantPairKey(v.size || 'STD', v.color || 'STD') === pairKey
    );

    const rawOverride = overrides?.[pairKey]?.toUpperCase().replace(/[^A-Z0-9]/g, '') || '';
    const existingClean = existing?.sku?.toUpperCase().replace(/[^A-Z0-9]/g, '') || '';
    const isLegacyNomad = (val: string) => val.startsWith('NOMAD') || val.startsWith('NMD');

    let sku =
      (rawOverride && !isLegacyNomad(rawOverride) ? rawOverride : '') ||
      (existingClean && !isLegacyNomad(existingClean) ? existingClean : '') ||
      buildVariantSku(productId, combo.size, combo.color, baseSku);

    while (usedSkus.has(sku)) {
      sku = generateRandomLuxurySku(9);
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
    sku: String(v.sku || '').toUpperCase().replace(/[^A-Z0-9]/g, ''),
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
    .select('id, is_active, size, color')
    .eq('product_id', productId);

  if (fetchError || !existingRows) return;

  const activeKeys = new Set(variants.map((v) => makeVariantPairKey(v.size, v.color)));
  const staleIds = existingRows
    .filter(
      (row: any) =>
        row.is_active !== false &&
        !activeKeys.has(makeVariantPairKey(row.size, row.color))
    )
    .map((row: any) => row.id)
    .filter(Boolean);

  if (staleIds.length === 0) return;

  const nowIso = new Date().toISOString();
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
};

export const purgeExpiredVariantArchives = async (): Promise<PurgeArchivesResult> => {
  const { data, error } = await supabase.rpc('purge_expired_variant_archives');
  if (error) {
    throw new Error(error.message);
  }
  return {
    deleted_archives: Number(data?.deleted_archives ?? 0),
    revoked_passports: Number(data?.revoked_passports ?? 0),
    executed_at: String(data?.executed_at ?? new Date().toISOString()),
  };
};
