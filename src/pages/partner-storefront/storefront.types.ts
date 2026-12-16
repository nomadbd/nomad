export interface StorefrontPartnerInfo {
  id: string;
  userId?: string | null;
  slug: string;
  displayName: string;
  discountPercent: number;
}

export interface StorefrontProductItem {
  id: string;
  name: string;
  category: string;
  regularPrice: number;
  discountedPrice: number;
  discountPercent: number;
  hasDiscount: boolean;
  imageUrl: string;
  colors: string[];
  sizes: string[];
  rawProduct: any;
}

export interface PartnerAttributionPayload {
  partnerId: string;
  partnerSlug: string;
  partnerName: string;
  discountPercent: number;
  attributedAt: number;
}

const PARTNER_ATTRIBUTION_KEY = 'nomad_partner_attribution';

export function savePartnerAttribution(payload: Omit<PartnerAttributionPayload, 'attributedAt'>): void {
  if (typeof window === 'undefined' || !payload.partnerId || !payload.partnerSlug) return;
  try {
    sessionStorage.setItem(
      PARTNER_ATTRIBUTION_KEY,
      JSON.stringify({
        ...payload,
        attributedAt: Date.now(),
      })
    );
  } catch {
    // ignore storage quota errors
  }
}

export function readPartnerAttribution(): PartnerAttributionPayload | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = sessionStorage.getItem(PARTNER_ATTRIBUTION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed?.partnerId || !parsed?.partnerSlug) return null;
    return parsed as PartnerAttributionPayload;
  } catch {
    return null;
  }
}

export function clearPartnerAttribution(): void {
  if (typeof window === 'undefined') return;
  try {
    sessionStorage.removeItem(PARTNER_ATTRIBUTION_KEY);
  } catch {
    // ignore
  }
}

export function computeDiscountedPrice(
  regularPrice: number,
  discountPercent: number
): number {
  const safePrice = Math.max(0, Number(regularPrice) || 0);
  const safeDiscount = Math.min(95, Math.max(0, Number(discountPercent) || 0));
  if (safeDiscount <= 0) return safePrice;
  return Math.max(0, Math.round(safePrice - (safePrice * safeDiscount) / 100));
}
