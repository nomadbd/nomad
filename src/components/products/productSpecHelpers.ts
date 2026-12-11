import {
  PRODUCT_EXTRA_DETAIL_KEY,
  PRODUCT_SPEC_KEYS,
} from '@/components/products/productConstants';
import { Product } from '@/components/products/productTypes';

export interface ProductSpecRow {
  key: string;
  value: string;
}

export interface ParsedProductSpecs {
  rows: ProductSpecRow[];
  extraDetails: string | null;
  hasAnyDetailContent: boolean;
}

export const getProductDetailValue = (
  details: Product['details'],
  targetKey: string
): string | null => {
  if (!details || typeof details !== 'object') return null;

  const normalizedTarget = targetKey.trim().toUpperCase();
  const compactTarget = normalizedTarget.replace(/\s+/g, '');

  const foundKey = Object.keys(details).find((key) => {
    const normalizedKey = key.trim().toUpperCase();
    return (
      normalizedKey === normalizedTarget ||
      normalizedKey.replace(/\s+/g, '') === compactTarget
    );
  });

  if (!foundKey) return null;

  const rawValue = details[foundKey];
  if (rawValue === null || rawValue === undefined || rawValue === '') {
    return null;
  }

  return String(rawValue);
};

export const parseProductSpecs = (
  details: Product['details']
): ParsedProductSpecs => {
  const rows: ProductSpecRow[] = [];

  for (const key of PRODUCT_SPEC_KEYS) {
    const value = getProductDetailValue(details, key);
    if (value) {
      rows.push({ key, value });
    }
  }

  const extraDetails = getProductDetailValue(details, PRODUCT_EXTRA_DETAIL_KEY);
  const hasAnyDetailContent = rows.length > 0 || Boolean(extraDetails);

  return {
    rows,
    extraDetails,
    hasAnyDetailContent,
  };
};
