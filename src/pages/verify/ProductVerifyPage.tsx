import React, { useEffect, useMemo, useState } from 'react';
import { supabase } from '@/supabaseClient';

interface VerifiedProductRecord {
  id: string | number;
  name?: string | null;
  sku?: string | null;
  status?: string | null;
  category?: string | null;
  category_name?: string | null;
}

export const ProductVerifyPage: React.FC = () => {
  const query = useMemo(() => {
    if (typeof window === 'undefined') {
      return { sku: '', id: '', token: '' };
    }
    const params = new URLSearchParams(window.location.search);
    return {
      sku: (params.get('sku') || '').trim(),
      id: (params.get('id') || '').trim(),
      token: (params.get('code') || params.get('ref') || '').trim(),
    };
  }, []);

  const [loading, setLoading] = useState<boolean>(true);
  const [record, setRecord] = useState<VerifiedProductRecord | null>(null);
  const [notFound, setNotFound] = useState<boolean>(false);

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
            .select('id, name, sku, status, category, category_name')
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
            .select('id, name, sku, status, category, category_name')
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
            .select('id, name, sku, status, category, category_name')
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
        } else {
          setRecord(data);
          setNotFound(false);
        }
      } catch {
        if (!active) return;
        setRecord(null);
        setNotFound(true);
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
  const resolvedCategory = record?.category_name || record?.category || '';

  return (
    <div
      style={{
        minHeight: '100dvh',
        backgroundColor: '#09090b',
        color: '#f4f4f5',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px 16px',
        boxSizing: 'border-box',
        fontFamily: "'Inter', 'Noto Sans Bengali', sans-serif",
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '420px',
          backgroundColor: '#111114',
          border: '1px solid #27272a',
          borderRadius: '14px',
          padding: '24px 20px',
          boxSizing: 'border-box',
          display: 'flex',
          flexDirection: 'column',
          gap: '18px',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderBottom: '1px solid #27272a',
            paddingBottom: '12px',
          }}
        >
          <span
            style={{
              fontSize: '15px',
              fontWeight: 800,
              letterSpacing: '2.4px',
              textTransform: 'uppercase',
              color: '#ffffff',
            }}
          >
            NOMAD
          </span>
          <span
            style={{
              fontSize: '10px',
              fontFamily: 'monospace',
              letterSpacing: '1px',
              textTransform: 'uppercase',
              color: '#a1a1aa',
            }}
          >
            AUTH CHECK
          </span>
        </div>

        {loading ? (
          <div
            style={{
              padding: '28px 12px',
              textAlign: 'center',
              fontSize: '12px',
              fontFamily: 'monospace',
              color: '#a1a1aa',
            }}
          >
            VERIFYING...
          </div>
        ) : notFound || !record ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div
              style={{
                display: 'inline-flex',
                alignSelf: 'flex-start',
                padding: '4px 10px',
                borderRadius: '999px',
                fontSize: '11px',
                fontWeight: 700,
                backgroundColor: 'rgba(239, 68, 68, 0.14)',
                border: '1px solid rgba(239, 68, 68, 0.35)',
                color: '#fca5a5',
              }}
            >
              NOT VERIFIED
            </div>
            <div style={{ fontSize: '14px', fontWeight: 600, color: '#ffffff' }}>
              Authentic record not found
            </div>
            <div style={{ fontSize: '12px', color: '#a1a1aa', lineHeight: 1.5 }}>
              SKU: <span style={{ fontFamily: 'monospace', color: '#e4e4e7' }}>{resolvedSku}</span>
            </div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div
              style={{
                display: 'inline-flex',
                alignSelf: 'flex-start',
                padding: '4px 10px',
                borderRadius: '999px',
                fontSize: '11px',
                fontWeight: 700,
                backgroundColor: 'rgba(34, 197, 94, 0.14)',
                border: '1px solid rgba(34, 197, 94, 0.35)',
                color: '#86efac',
              }}
            >
              AUTHENTIC · VERIFIED
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <span
                style={{
                  fontSize: '10px',
                  fontFamily: 'monospace',
                  color: '#a1a1aa',
                  letterSpacing: '1px',
                  textTransform: 'uppercase',
                }}
              >
                SKU
              </span>
              <span
                style={{
                  fontSize: '14px',
                  fontFamily: 'monospace',
                  fontWeight: 700,
                  color: '#ffffff',
                  overflowWrap: 'anywhere',
                }}
              >
                {record.sku || resolvedSku}
              </span>
            </div>

            {record.name && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <span
                  style={{
                    fontSize: '10px',
                    fontFamily: 'monospace',
                    color: '#a1a1aa',
                    letterSpacing: '1px',
                    textTransform: 'uppercase',
                  }}
                >
                  ITEM
                </span>
                <span style={{ fontSize: '14px', fontWeight: 600, color: '#f4f4f5' }}>
                  {record.name}
                </span>
              </div>
            )}

            {resolvedCategory && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <span
                  style={{
                    fontSize: '10px',
                    fontFamily: 'monospace',
                    color: '#a1a1aa',
                    letterSpacing: '1px',
                    textTransform: 'uppercase',
                  }}
                >
                  COLLECTION
                </span>
                <span
                  style={{
                    fontSize: '12px',
                    color: '#d4d4d8',
                    textTransform: 'uppercase',
                    letterSpacing: '0.6px',
                  }}
                >
                  {resolvedCategory}
                </span>
              </div>
            )}
          </div>
        )}

        <div
          style={{
            borderTop: '1px solid #27272a',
            paddingTop: '14px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <a
            href="/"
            style={{
              fontSize: '12px',
              color: '#b8b8b8',
              textDecoration: 'none',
            }}
          >
            Storefront
          </a>
          <span style={{ fontSize: '10px', fontFamily: 'monospace', color: '#71717a' }}>
            OFFICIAL REGISTRY
          </span>
        </div>
      </div>
    </div>
  );
};

export default ProductVerifyPage;
