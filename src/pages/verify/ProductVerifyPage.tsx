import React, { useEffect, useMemo, useState } from 'react';
import { supabase } from '@/supabaseClient';

interface VerifiedProductRecord {
  id: string | number;
  name?: string | null;
  sku?: string | null;
  status?: string | null;
  details?: Record<string, any> | null;
}

const extractSpecValue = (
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
  const [verifiedAt, setVerifiedAt] = useState<string>('');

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
  const materialValue = extractSpecValue(record?.details, [
    'material',
    'fabric',
    'composition',
    'materials',
  ]);
  const originValue = extractSpecValue(record?.details, [
    'made_in',
    'made in',
    'origin',
    'atelier',
  ]);
  const careValue = extractSpecValue(record?.details, [
    'care',
    'care_instructions',
    'care instructions',
    'maintenance',
  ]);

  const conciergeSubject = encodeURIComponent(
    `Client Concierge · Passport ${resolvedSku}`
  );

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
          maxWidth: '440px',
          backgroundColor: '#111114',
          border: '1px solid #27272a',
          borderRadius: '14px',
          padding: '26px 22px',
          boxSizing: 'border-box',
          display: 'flex',
          flexDirection: 'column',
          gap: '20px',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'baseline',
            justifyContent: 'space-between',
            borderBottom: '1px solid #27272a',
            paddingBottom: '14px',
          }}
        >
          <span
            style={{
              fontSize: '16px',
              fontWeight: 800,
              letterSpacing: '2.8px',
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
              letterSpacing: '1.2px',
              textTransform: 'uppercase',
              color: '#a1a1aa',
            }}
          >
            DIGITAL PASSPORT
          </span>
        </div>

        {loading ? (
          <div
            style={{
              padding: '32px 12px',
              textAlign: 'center',
              fontSize: '12px',
              fontFamily: 'monospace',
              color: '#a1a1aa',
            }}
          >
            CONSULTING ARCHIVE...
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
              RECORD NOT FOUND
            </div>
            <div style={{ fontSize: '14px', fontWeight: 600, color: '#ffffff' }}>
              No official passport entry matched this code
            </div>
            <div style={{ fontSize: '12px', color: '#a1a1aa', lineHeight: 1.5 }}>
              Reference:{' '}
              <span style={{ fontFamily: 'monospace', color: '#e4e4e7' }}>
                {resolvedSku}
              </span>
            </div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '8px',
                flexWrap: 'wrap',
              }}
            >
              <div
                style={{
                  display: 'inline-flex',
                  padding: '4px 11px',
                  borderRadius: '999px',
                  fontSize: '11px',
                  fontWeight: 700,
                  letterSpacing: '0.6px',
                  backgroundColor: 'rgba(34, 197, 94, 0.14)',
                  border: '1px solid rgba(34, 197, 94, 0.35)',
                  color: '#86efac',
                }}
              >
                AUTHENTIC · VERIFIED
              </div>
              {verifiedAt && (
                <span
                  style={{
                    fontSize: '10px',
                    fontFamily: 'monospace',
                    color: '#71717a',
                  }}
                >
                  {verifiedAt}
                </span>
              )}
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
                  PIECE
                </span>
                <span style={{ fontSize: '15px', fontWeight: 600, color: '#ffffff' }}>
                  {record.name}
                </span>
              </div>
            )}

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: originValue ? '1fr 1fr' : '1fr',
                gap: '12px',
                borderTop: '1px solid #1f1f23',
                paddingTop: '12px',
              }}
            >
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
                  REFERENCE
                </span>
                <span
                  style={{
                    fontSize: '13px',
                    fontFamily: 'monospace',
                    fontWeight: 700,
                    color: '#f4f4f5',
                    overflowWrap: 'anywhere',
                  }}
                >
                  {record.sku || resolvedSku}
                </span>
              </div>

              {originValue && (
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
                    ORIGIN
                  </span>
                  <span style={{ fontSize: '13px', color: '#e4e4e7' }}>
                    {originValue}
                  </span>
                </div>
              )}
            </div>

            {materialValue && (
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '4px',
                  borderTop: '1px solid #1f1f23',
                  paddingTop: '12px',
                }}
              >
                <span
                  style={{
                    fontSize: '10px',
                    fontFamily: 'monospace',
                    color: '#a1a1aa',
                    letterSpacing: '1px',
                    textTransform: 'uppercase',
                  }}
                >
                  MATERIAL
                </span>
                <span style={{ fontSize: '13px', color: '#e4e4e7', lineHeight: 1.5 }}>
                  {materialValue}
                </span>
              </div>
            )}

            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '4px',
                borderTop: '1px solid #1f1f23',
                paddingTop: '12px',
              }}
            >
              <span
                style={{
                  fontSize: '10px',
                  fontFamily: 'monospace',
                  color: '#a1a1aa',
                  letterSpacing: '1px',
                  textTransform: 'uppercase',
                }}
              >
                CARE & PRESERVATION
              </span>
              <span style={{ fontSize: '12px', color: '#d4d4d8', lineHeight: 1.6 }}>
                {careValue ||
                  'Specialist garment care recommended. Store on contoured support away from direct heat, humidity, and harsh light.'}
              </span>
            </div>

            <div
              style={{
                display: 'flex',
                gap: '10px',
                paddingTop: '4px',
              }}
            >
              <a
                href={`mailto:concierge@nomad.example?subject=${conciergeSubject}`}
                style={{
                  flex: 1,
                  textAlign: 'center',
                  padding: '9px 12px',
                  borderRadius: '8px',
                  border: '1px solid #3f3f46',
                  color: '#f4f4f5',
                  fontSize: '11px',
                  letterSpacing: '0.8px',
                  textTransform: 'uppercase',
                  textDecoration: 'none',
                }}
              >
                Care & Service
              </a>
              <a
                href={`mailto:concierge@nomad.example?subject=${encodeURIComponent(
                  `Discrepancy Report · ${resolvedSku}`
                )}`}
                style={{
                  flex: 1,
                  textAlign: 'center',
                  padding: '9px 12px',
                  borderRadius: '8px',
                  border: '1px solid #27272a',
                  color: '#a1a1aa',
                  fontSize: '11px',
                  letterSpacing: '0.8px',
                  textTransform: 'uppercase',
                  textDecoration: 'none',
                }}
              >
                Report Issue
              </a>
            </div>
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
            Official House
          </a>
          <span style={{ fontSize: '10px', fontFamily: 'monospace', color: '#71717a' }}>
            ARCHIVE REGISTRY
          </span>
        </div>
      </div>
    </div>
  );
};

export default ProductVerifyPage;
