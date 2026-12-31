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

const NON_TEXTILE_CATEGORY_KEYWORDS = [
  'shoe',
  'shoes',
  'footwear',
  'sneaker',
  'boot',
  'boots',
  'sandal',
  'loafer',
  'bag',
  'bags',
  'belt',
  'watch',
  'jewelry',
  'jewellery',
  'accessory',
  'accessories',
  'perfume',
  'fragrance',
  'sunglasses',
  'eyewear',
];

export const isTextileCategory = (category?: string | null): boolean => {
  const normalized = (category || '').trim().toLowerCase();
  if (!normalized) return true;
  return !NON_TEXTILE_CATEGORY_KEYWORDS.some((keyword) =>
    normalized.includes(keyword)
  );
};

export const formatGsmValue = (raw: string): string => {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (/gsm/i.test(trimmed)) return trimmed;
  return `${trimmed} gsm`;
};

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

  return String(rawValue).trim();
};

export const parseProductSpecs = (
  details: Product['details'],
  category?: string | null
): ParsedProductSpecs => {
  const rows: ProductSpecRow[] = [];
  const allowGsm = isTextileCategory(category);

  for (const key of PRODUCT_SPEC_KEYS) {
    if (key === 'GSM' && !allowGsm) continue;
    const rawValue = getProductDetailValue(details, key);
    if (rawValue) {
      const value = key === 'GSM' ? formatGsmValue(rawValue) : rawValue;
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

export const formatEditorialSpecLine = (row: ProductSpecRow): string => {
  const value = row.value.trim();
  const normalizedKey = row.key.trim().toUpperCase();

  switch (normalizedKey) {
    case 'FIT':
      return /fit/i.test(value) ? `${value} silhouette` : `${value} fit`;
    case 'GSM':
      return `Woven at ${value} for balanced drape`;
    case 'MATERIAL':
      return `Composed of ${value}`;
    case 'CARE':
      return value;
    case 'MADE IN':
      return /^crafted in|^made in/i.test(value) ? value : `Crafted in ${value}`;
    default:
      return value;
  }
};
