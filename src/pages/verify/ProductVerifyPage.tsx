import React, { useEffect, useMemo, useState } from 'react';
import { supabase } from '@/supabaseClient';
import {
  VerifyPassportCard,
  VerifiedProductRecord,
  VerifyQueryParams,
} from '@/components/verify';
import { ReportSheet } from '@/components/reports';

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

type ProductVerifyRecordWithUnit = VerifiedProductRecord & {
  unit_id?: string | null;
  unit_status?: string | null;
  sold_at?: string | null;
  reserved_at?: string | null;
  verification_scope?: 'unit' | 'catalog';
};

interface ProductUnitRow {
  id: string;
  product_id: string;
  variant_id: string;
  sku: string;
  status: string;
  reserved_at: string | null;
  sold_at: string | null;
}

export const ProductVerifyPage: React.FC = () => {
  const query = useMemo<VerifyQueryParams>(() => {
    if (typeof window === 'undefined') {
      return { sku: '', id: '', token: '', fullUrl: '' };
    }
    const params = new URLSearchParams(window.location.search);
    return {
      sku: (params.get('sku') || '').trim(),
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
  const [record, setRecord] = useState<ProductVerifyRecordWithUnit | null>(null);
  const [notFound, setNotFound] = useState<boolean>(false);
  const [verifiedAt, setVerifiedAt] = useState<string>('');
  const [isReportOpen, setIsReportOpen] = useState<boolean>(false);

  useEffect(() => {
    let active = true;

    const verifyProduct = async () => {
      const lookupSku = query.sku;
      const lookupId = query.id;
      const lookupToken = query.token;
      const lookupUnitId = unitParam;

      if (!lookupUnitId && !lookupSku && !lookupId && !lookupToken) {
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
        let matchedUnit: ProductUnitRow | null = null;
        let data: ProductVerifyRecordWithUnit | null = null;

        if (lookupUnitId && UUID_REGEX.test(lookupUnitId)) {
          const unitRes = await supabase
            .from('product_units')
            .select('id, product_id, variant_id, sku, status, reserved_at, sold_at')
            .eq('id', lookupUnitId)
            .limit(1)
            .maybeSingle();

          if (!unitRes.error && unitRes.data) {
            matchedUnit = unitRes.data as ProductUnitRow;

            const prodRes = await supabase
              .from('products')
              .select('id, name, sku, status, details')
              .eq('id', matchedUnit.product_id)
              .limit(1)
              .maybeSingle();

            if (!prodRes.error && prodRes.data) {
              data = {
                ...(prodRes.data as VerifiedProductRecord),
                sku: matchedUnit.sku || (prodRes.data as VerifiedProductRecord).sku,
                unit_id: matchedUnit.id,
                unit_status: matchedUnit.status,
                sold_at: matchedUnit.sold_at,
                reserved_at: matchedUnit.reserved_at,
                verification_scope: 'unit',
              };
            } else {
              data = {
                id: matchedUnit.product_id,
                name: 'NOMAD UNIT',
                sku: matchedUnit.sku,
                status: matchedUnit.status,
                details: null,
                unit_id: matchedUnit.id,
                unit_status: matchedUnit.status,
                sold_at: matchedUnit.sold_at,
                reserved_at: matchedUnit.reserved_at,
                verification_scope: 'unit',
              } as ProductVerifyRecordWithUnit;
            }
          }
        }

        if (!data && lookupSku) {
          const res = await supabase
            .from('products')
            .select('id, name, sku, status, details')
            .ilike('sku', lookupSku)
            .limit(1)
            .maybeSingle();

          if (!res.error && res.data) {
            data = {
              ...(res.data as VerifiedProductRecord),
              verification_scope: 'catalog',
            };
          }
        }

        if (!data && lookupId) {
          const res = await supabase
            .from('products')
            .select('id, name, sku, status, details')
            .eq('id', lookupId)
            .limit(1)
            .maybeSingle();

          if (!res.error && res.data) {
            data = {
              ...(res.data as VerifiedProductRecord),
              verification_scope: 'catalog',
            };
          }
        }

        if (!data && lookupToken) {
          const res = await supabase
            .from('products')
            .select('id, name, sku, status, details')
            .or(`sku.ilike.${lookupToken},id.eq.${lookupToken}`)
            .limit(1)
            .maybeSingle();

          if (!res.error && res.data) {
            data = {
              ...(res.data as VerifiedProductRecord),
              verification_scope: 'catalog',
            };
          }
        }

        if (!active) return;

        const normalizedStatus = String(data?.status || '').toLowerCase();
        const isArchivedOrHidden =
          normalizedStatus === 'archived' || normalizedStatus === 'hidden';

        if (!data || isArchivedOrHidden) {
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
              hour: '2-digit',
              minute: '2-digit',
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

  const resolvedSku = record?.sku || query.sku || query.token || 'N/A';

  return (
    <div
      style={{
        minHeight: '100dvh',
        backgroundColor: '#09090b',
        color: '#f4f4f5',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px 14px',
        boxSizing: 'border-box',
        fontFamily: "'Inter', 'Noto Sans Bengali', sans-serif",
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
