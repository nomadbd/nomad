export type PassportVerifyStatus = 'VERIFIED' | 'VERIFIED_ARCHIVED' | 'INVALID_REVOKED';

export interface VerifiedProductRecord {
  id: string | number;
  name?: string | null;
  sku?: string | null;
  status?: string | null;
  details?: Record<string, any> | null;
  variant_id?: string | null;
  size?: string | null;
  color?: string | null;
  unit_id?: string | null;
  unit_status?: string | null;
  sold_at?: string | null;
  reserved_at?: string | null;
  verification_scope?: 'unit' | 'variant' | 'passport' | 'catalog';
  passport_status?: PassportVerifyStatus;
  archived_at?: string | null;
  expires_at?: string | null;
}

export interface VerifyQueryParams {
  sku: string;
  id: string;
  token: string;
  fullUrl: string;
}

export const extractSpecValue = (
  details: Record<string, any> | null | undefined,
  keys: string[]
): string => {
  if (!details || typeof details !== 'object') return '';
  const entries = Object.entries(details);
  for (const target of keys) {
    const normalizedTarget = target.toLowerCase().replace(/[\s_-]+/g, '');
    const match = entries.find(
      ([k, v]) =>
        k.toLowerCase().replace(/[\s_-]+/g, '') === normalizedTarget &&
        v !== null &&
        v !== undefined &&
        String(v).trim() !== ''
    );
    if (match) {
      return Array.isArray(match[1]) ? match[1].join(', ') : String(match[1]).trim();
    }
  }
  return '';
};

export const formatUnitDate = (value?: string | null): string => {
  if (!value) return '';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
};
