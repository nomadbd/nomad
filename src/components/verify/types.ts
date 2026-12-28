export interface VerifiedProductRecord {
  id: string | number;
  name?: string | null;
  sku?: string | null;
  status?: string | null;
  details?: Record<string, any> | null;
  unit_id?: string | null;
  unit_status?: string | null;
  sold_at?: string | null;
  reserved_at?: string | null;
  verification_scope?: 'unit' | 'catalog';
}

export interface VerifyQueryParams {
  sku: string;
  id: string;
  token: string;
  fullUrl: string;
}
