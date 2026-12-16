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

export function computeDiscountedPrice(
  regularPrice: number,
  discountPercent: number
): number {
  const safePrice = Math.max(0, Number(regularPrice) || 0);
  const safeDiscount = Math.min(95, Math.max(0, Number(discountPercent) || 0));
  if (safeDiscount <= 0) return safePrice;
  return Math.max(0, Math.round(safePrice - (safePrice * safeDiscount) / 100));
}
