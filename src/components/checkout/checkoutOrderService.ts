import { supabase } from '@/supabaseClient';
import { CartItem } from './checkoutTypes';

export interface ValidatedPartnerInfo {
  id: string;
  assigned_slug: string;
  discount_percent: number;
  visibleProductIds: Set<string>;
}

export interface HydratedOrderItem extends CartItem {
  variant_id: string | null;
  sku: string | null;
}

export const hydrateItemsWithVariants = async (
  items: CartItem[]
): Promise<HydratedOrderItem[]> => {
  const productIds = Array.from(new Set(items.map((i) => i.id).filter(Boolean)));
  if (productIds.length === 0) {
    return items.map((i) => ({ ...i, variant_id: i.variant_id || null, sku: i.sku || null }));
  }

  const { data: variants } = await supabase
    .from('product_variants')
    .select('id, product_id, size, color, sku')
    .in('product_id', productIds);

  const variantList = variants || [];

  return items.map((item) => {
    if (item.variant_id && item.sku) {
      return { ...item, variant_id: item.variant_id, sku: item.sku.toUpperCase() };
    }

    const matched = variantList.find(
      (v: any) =>
        String(v.product_id) === String(item.id) &&
        String(v.size || 'STD') === String(item.size || 'STD') &&
        String(v.color || 'STD') === String(item.color || 'STD')
    );

    return {
      ...item,
      variant_id: item.variant_id || matched?.id || null,
      sku: (item.sku || matched?.sku || null)?.toUpperCase() || null,
    };
  });
};

export const validatePartnerItems = async (
  items: CartItem[]
): Promise<{ valid: boolean; message?: string; partnerMap: Map<string, ValidatedPartnerInfo> }> => {
  const partnerMap = new Map<string, ValidatedPartnerInfo>();

  const slugs = Array.from(
    new Set(
      items
        .map((item) => (item.partner_slug || '').trim().toLowerCase())
        .filter(Boolean)
    )
  );

  if (slugs.length === 0) {
    return { valid: true, partnerMap };
  }

  const { data: partners, error: partnerError } = await supabase
    .from('affiliate_partners')
    .select('id, assigned_slug, discount_percent, is_registered, is_active')
    .in('assigned_slug', slugs)
    .eq('is_registered', true)
    .eq('is_active', true);

  if (partnerError) {
    return {
      valid: false,
      message: 'UNABLE TO VERIFY PARTNER STORE STATUS. PLEASE TRY AGAIN.',
      partnerMap,
    };
  }

  const activeBySlug = new Map<string, { id: string; assigned_slug: string; discount_percent: number }>();
  (partners || []).forEach((p: any) => {
    const normalized = String(p.assigned_slug || '').trim().toLowerCase();
    if (normalized && p.id) {
      activeBySlug.set(normalized, {
        id: p.id,
        assigned_slug: normalized,
        discount_percent: Number(p.discount_percent ?? 0),
      });
    }
  });

  for (const slug of slugs) {
    if (!activeBySlug.has(slug)) {
      return {
        valid: false,
        message: `PARTNER STORE "${slug.toUpperCase()}" IS INACTIVE OR UNAVAILABLE. REMOVE ITS ITEMS FROM CART TO PROCEED.`,
        partnerMap,
      };
    }
  }

  const partnerIds = Array.from(activeBySlug.values()).map((p) => p.id);
  const { data: accessRows, error: accessError } = await supabase
    .from('affiliate_partner_products')
    .select('partner_id, product_id, is_visible')
    .in('partner_id', partnerIds)
    .eq('is_visible', true);

  if (accessError) {
    return {
      valid: false,
      message: 'UNABLE TO VERIFY PARTNER PRODUCT ACCESS. PLEASE TRY AGAIN.',
      partnerMap,
    };
  }

  const visibleByPartnerId = new Map<string, Set<string>>();
  (accessRows || []).forEach((row: any) => {
    if (!row.partner_id || !row.product_id) return;
    const set = visibleByPartnerId.get(row.partner_id) || new Set<string>();
    set.add(String(row.product_id));
    visibleByPartnerId.set(row.partner_id, set);
  });

  activeBySlug.forEach((info, slug) => {
    partnerMap.set(slug, {
      ...info,
      visibleProductIds: visibleByPartnerId.get(info.id) || new Set<string>(),
    });
  });

  for (const item of items) {
    const slug = (item.partner_slug || '').trim().toLowerCase();
    if (!slug) continue;
    const info = partnerMap.get(slug);
    if (!info || !info.visibleProductIds.has(String(item.id))) {
      return {
        valid: false,
        message: `"${item.name}" IS NO LONGER AVAILABLE UNDER PARTNER "${slug.toUpperCase()}". REMOVE IT FROM CART TO PROCEED.`,
        partnerMap,
      };
    }
  }

  return { valid: true, partnerMap };
};
