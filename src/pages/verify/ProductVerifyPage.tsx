import React, { useEffect, useMemo, useState } from 'react';
import { supabase } from '@/supabaseClient';
import {
  VerifyPassportCard,
  VerifiedProductRecord,
  VerifyQueryParams,
} from '@/components/verify';
import { ReportSheet } from '@/components/reports';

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

  const [loading, setLoading] = useState<boolean>(true);
  const [record, setRecord] = useState<VerifiedProductRecord | null>(null);
  const [notFound, setNotFound] = useState<boolean>(false);
  const [verifiedAt, setVerifiedAt] = useState<string>('');
  const [isReportOpen, setIsReportOpen] = useState<boolean>(false);

  useEffect(() => {
    let active = true;

    const verifyProduct = async () => {
      const lookupSku = query.sku;
      const lookupId = query.id;
      const lookupToken = query.token;

      if (!lookupSku && !lookupId && !lookupToken) {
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
        let data: VerifiedProductRecord | null = null;

        if (lookupSku) {
          const res = await supabase
            .from('products')
            .select('id, name, sku, status, details')
            .ilike('sku', lookupSku)
            .limit(1)
            .maybeSingle();

          if (!res.error && res.data) {
            data = res.data as VerifiedProductRecord;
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
            data = res.data as VerifiedProductRecord;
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
            data = res.data as VerifiedProductRecord;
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
  }, [query.sku, query.id, query.token]);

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
