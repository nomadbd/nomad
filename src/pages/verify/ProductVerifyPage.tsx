import React, { useEffect, useMemo, useState } from 'react';
import { supabase } from '@/supabaseClient';
import { formatLuxurySku, normalizeSkuForLookup } from '@/utils/skuFormat';
import {
  VerifyPassportCard,
  VerifiedProductRecord,
  VerifyQueryParams,
} from '@/components/verify';
import { ReportSheet } from '@/components/reports';

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

type PassportVerifyStatus = 'VERIFIED' | 'VERIFIED_ARCHIVED' | 'INVALID_REVOKED';

type ProductVerifyRecordWithVariant = VerifiedProductRecord & {
  variant_id?: string | null;
  size?: string | null;
  color?: string | null;
  unit_id?: string | null;
  unit_status?: string | null;
  sold_at?: string | null;
  reserved_at?: string | null;
  verification_scope?: 'unit' | 'variant' | 'passport';
  passport_status?: PassportVerifyStatus;
  archived_at?: string | null;
  expires_at?: string | null;
};

interface ProductUnitRpcRow {
  id: string;
  product_id: string;
  variant_id: string;
  sku: string;
  status: string;
  reserved_at: string | null;
  sold_at: string | null;
  created_at: string;
}

interface ProductVariantRow {
  id: string;
  product_id: string;
  sku: string;
  size?: string | null;
  color?: string | null;
  is_active?: boolean | null;
}

interface VerifyQrPassportRpcResponse {
  valid?: boolean;
  status?: PassportVerifyStatus;
  reason?: string;
  passport_code?: string;
  sku?: string;
  size?: string;
  color?: string;
  product_name?: string;
  archived_at?: string;
  expires_at?: string;
}

export const ProductVerifyPage: React.FC = () => {
  const query = useMemo<VerifyQueryParams>(() => {
    if (typeof window === 'undefined') {
      return { sku: '', id: '', token: '', fullUrl: '' };
    }
    const params = new URLSearchParams(window.location.search);
    return {
      sku: normalizeSkuForLookup(params.get('sku')),
      id: (params.get('id') || '').trim(),
      token: (params.get('code') || params.get('ref') || '').trim(),
      fullUrl: window.location.href,
    };
  }, []);

  const unitParam = useMemo<string>(() => {
    if (typeof window === 'undefined') return '';
    const params = new URLSearchParams(window.location.search);
    const explicitUnit = (params.get('unit') || '').trim();
    if (explicitUnit) return explicitUnit;
    if (query.id && UUID_REGEX.test(query.id)) return query.id;
    return '';
  }, [query.id]);

  const [loading, setLoading] = useState<boolean>(true);
  const [record, setRecord] = useState<ProductVerifyRecordWithVariant | null>(null);
  const [notFound, setNotFound] = useState<boolean>(false);
  const [verifiedAt, setVerifiedAt] = useState<string>('');
  const [isReportOpen, setIsReportOpen] = useState<boolean>(false);

  useEffect(() => {
    let active = true;

    const fetchProductBase = async (productId: string) => {
      const res = await supabase
        .from('products')
        .select('id, name, status, details')
        .eq('id', productId)
        .limit(1)
        .maybeSingle();

      return !res.error && res.data
        ? (res.data as Omit<VerifiedProductRecord, 'sku'>)
        : null;
    };

    const verifyProduct = async () => {
      const lookupSku = normalizeSkuForLookup(query.sku);
      const lookupId = query.id;
      const lookupToken = query.token;
      const lookupUnitId = unitParam;
      const skuOrToken = lookupSku || lookupToken;

      if (!lookupUnitId && !skuOrToken && !lookupId) {
        if (active) {
          setRecord(null);
          setNotFound(true);
          setLoading(false);
        }
        return;
      }

      setLoading(true);
      setNotFound(false);

      try {
        let data: ProductVerifyRecordWithVariant | null = null;
        let passportInvalid = false;

        if (lookupToken) {
          const { data: rpcData, error: rpcError } = await supabase.rpc(
            'verify_qr_passport',
            { p_code: lookupToken }
          );

          const res = (rpcData || null) as VerifyQrPassportRpcResponse | null;
          if (!rpcError && res) {
            if (res.valid && (res.status === 'VERIFIED' || res.status === 'VERIFIED_ARCHIVED')) {
              const cleanPassportSku = normalizeSkuForLookup(res.sku || lookupSku || lookupToken);
              data = {
                id: lookupId || res.passport_code || lookupToken,
                name: res.product_name || 'NOMAD PASSPORT',
                sku: cleanPassportSku,
                status: res.status === 'VERIFIED_ARCHIVED' ? 'archived' : 'active',
                details: null,
                size: res.size ?? null,
                color: res.color ?? null,
                verification_scope: 'passport',
                passport_status: res.status,
                archived_at: res.archived_at ?? null,
                expires_at: res.expires_at ?? null,
              };
            } else {
              passportInvalid = true;
            }
          }
        }

        if (!data && !passportInvalid && lookupUnitId && UUID_REGEX.test(lookupUnitId)) {
          const { data: rpcRows, error: rpcError } = await supabase.rpc(
            'verify_product_unit',
            { p_unit_id: lookupUnitId }
          );

          const matchedUnit =
            !rpcError && Array.isArray(rpcRows) && rpcRows.length > 0
              ? (rpcRows[0] as ProductUnitRpcRow)
              : null;

          if (matchedUnit) {
            const baseProduct = await fetchProductBase(matchedUnit.product_id);
            data = {
              id: matchedUnit.product_id,
              name: baseProduct?.name || 'NOMAD UNIT',
              sku: normalizeSkuForLookup(matchedUnit.sku),
              status: baseProduct?.status || matchedUnit.status,
              details: baseProduct?.details ?? null,
              variant_id: matchedUnit.variant_id,
              unit_id: matchedUnit.id,
              unit_status: matchedUnit.status,
              sold_at: matchedUnit.sold_at,
              reserved_at: matchedUnit.reserved_at,
              verification_scope: 'unit',
              passport_status: 'VERIFIED',
            };
          }
        }

        if (!data && !passportInvalid && lookupSku) {
          const variantRes = await supabase
            .from('product_variants')
            .select('id, product_id, sku, size, color, is_active')
            .ilike('sku', lookupSku)
            .limit(1)
            .maybeSingle();

          if (!variantRes.error && variantRes.data) {
            const variant = variantRes.data as ProductVariantRow;
            const baseProduct = await fetchProductBase(variant.product_id);

            if (baseProduct) {
              data = {
                ...baseProduct,
                sku: normalizeSkuForLookup(variant.sku),
                variant_id: variant.id,
                size: variant.size ?? null,
                color: variant.color ?? null,
                verification_scope: 'variant',
                passport_status: variant.is_active === false ? 'VERIFIED_ARCHIVED' : 'VERIFIED',
              };
            }
          }
        }

        if (!data && !passportInvalid && lookupId && UUID_REGEX.test(lookupId)) {
          const variantById = await supabase
            .from('product_variants')
            .select('id, product_id, sku, size, color, is_active')
            .eq('id', lookupId)
            .limit(1)
            .maybeSingle();

          if (!variantById.error && variantById.data) {
            const variant = variantById.data as ProductVariantRow;
            const baseProduct = await fetchProductBase(variant.product_id);

            if (baseProduct) {
              data = {
                ...baseProduct,
                sku: normalizeSkuForLookup(variant.sku),
                variant_id: variant.id,
                size: variant.size ?? null,
                color: variant.color ?? null,
                verification_scope: 'variant',
                passport_status: variant.is_active === false ? 'VERIFIED_ARCHIVED' : 'VERIFIED',
              };
            }
          }
        }

        if (!active) return;

        const normalizedStatus = String(data?.status || '').toLowerCase();
        const isHidden = normalizedStatus === 'hidden';

        if (!data || isHidden || passportInvalid) {
          setRecord(null);
          setNotFound(true);
          setVerifiedAt('');
        } else {
          setRecord(data);
          setNotFound(false);
          setVerifiedAt(
            new Date().toLocaleString('en-GB', {
              day: '2-digit',
              month: 'short',
              year: 'numeric',
            })
          );
        }
      } catch {
        if (!active) return;
        setRecord(null);
        setNotFound(true);
        setVerifiedAt('');
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    verifyProduct();

    return () => {
      active = false;
    };
  }, [query.sku, query.id, query.token, unitParam]);

  const rawSku = record?.sku || query.sku || query.token || '';
  const resolvedSku = rawSku ? formatLuxurySku(rawSku) : 'N/A';

  return (
    <div
      style={{
        minHeight: '100dvh',
        backgroundColor: '#0c0b0a',
        color: '#f2efe9',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '28px 16px',
        boxSizing: 'border-box',
        fontFamily: "ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
      }}
    >
      <VerifyPassportCard
        loading={loading}
        record={record}
        notFound={notFound}
        verifiedAt={verifiedAt}
        resolvedSku={resolvedSku}
        onOpenReport={() => setIsReportOpen(true)}
      />

      <ReportSheet
        isOpen={isReportOpen}
        productId={record?.id != null ? String(record.id) : query.id || null}
        sku={resolvedSku}
        verifyUrl={query.fullUrl || null}
        onClose={() => setIsReportOpen(false)}
      />
    </div>
  );
};

export default ProductVerifyPage;
