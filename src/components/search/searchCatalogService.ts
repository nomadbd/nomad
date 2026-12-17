import { supabase } from '@/supabaseClient';
import { SearchProduct, toSearchProduct } from './searchTypes';

interface PartnerRecord {
  id: string;
  user_id: string | null;
}

interface PartnerProductAssignment {
  product_id: string;
}

interface CacheEntry {
  items: SearchProduct[];
  expiresAt: number;
}

const CACHE_TTL_MS = 2 * 60 * 1000;
const catalogCache = new Map<string, CacheEntry>();

export function clearSearchCatalogCache(partnerSlug?: string | null): void {
  if (typeof partnerSlug === 'string') {
    catalogCache.delete((partnerSlug || '').trim().toLowerCase() || '__global__');
    return;
  }
  catalogCache.clear();
}

export async function fetchSearchCatalog(
  partnerSlug?: string | null
): Promise<SearchProduct[]> {
  const cleanSlug = (partnerSlug || '').trim().toLowerCase();
  const cacheKey = cleanSlug || '__global__';
  const now = Date.now();
  const cached = catalogCache.get(cacheKey);

  if (cached && cached.expiresAt > now) {
    return cached.items;
  }

  let items: SearchProduct[] = [];

  if (cleanSlug) {
    const { data: partnerRow, error: partnerError } = await supabase
      .from('affiliate_partners')
      .select('id, user_id')
      .eq('assigned_slug', cleanSlug)
      .eq('is_registered', true)
      .eq('is_active', true)
      .maybeSingle();

    if (partnerError) {
      throw partnerError;
    }

    const partner = partnerRow as PartnerRecord | null;
    if (!partner) {
      return [];
    }

    const targetIds = Array.from(
      new Set([partner.id, partner.user_id].filter((id): id is string => Boolean(id)))
    );

    if (targetIds.length === 0) {
      return [];
    }

    const { data: assignedRows, error: assignError } = await supabase
      .from('affiliate_partner_products')
      .select('product_id')
      .in('partner_id', targetIds)
      .eq('is_visible', true);

    if (assignError) {
      throw assignError;
    }

    const visibleIds = Array.from(
      new Set(
        ((assignedRows as PartnerProductAssignment[] | null) ?? [])
          .map((row) => row.product_id)
          .filter(Boolean)
      )
    );

    if (visibleIds.length === 0) {
      return [];
    }

    const { data: productRows, error: productError } = await supabase
      .from('products')
      .select(`
        *,
        product_media (
          media_url,
          media_type
        )
      `)
      .in('id', visibleIds)
      .order('created_at', { ascending: false });

    if (productError) {
      throw productError;
    }

    items = (productRows ?? []).map(toSearchProduct);
  } else {
    const { data: allRows, error: allError } = await supabase
      .from('products')
      .select(`
        *,
        product_media (
          media_url,
          media_type
        )
      `)
      .order('created_at', { ascending: false });

    if (allError) {
      throw allError;
    }

    items = (allRows ?? []).map(toSearchProduct);
  }

  catalogCache.set(cacheKey, {
    items,
    expiresAt: now + CACHE_TTL_MS,
  });

  return items;
}
