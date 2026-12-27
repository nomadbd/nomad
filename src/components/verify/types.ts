export interface VerifiedProductRecord {
  id: string | number;
  name?: string | null;
  sku?: string | null;
  status?: string | null;
  details?: Record<string, any> | null;
}

export interface VerifyQueryParams {
  sku: string;
  id: string;
  token: string;
  fullUrl: string;
}
