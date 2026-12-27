import React, { useEffect, useMemo, useState } from 'react';
import { supabase } from '@/supabaseClient';

interface VerifiedProductRecord {
  id: string | number;
  name?: string | null;
  sku?: string | null;
  status?: string | null;
  details?: Record<string, any> | null;
}

type IssueCategory =
  | 'COUNTERFEIT'
  | 'WRONG_SKU'
  | 'DAMAGED'
  | 'MISSING_INFO'
  | 'GENERAL';

interface SubmittedReportReceipt {
  reference_code: string;
  status: string;
  reporter_name: string;
  reporter_email: string;
  sku: string;
}

const EMAIL_REGEX = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;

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

  // Report modal state
  const [isReportOpen, setIsReportOpen] = useState<boolean>(false);
  const [issueCategory, setIssueCategory] = useState<IssueCategory>('COUNTERFEIT');
  const [reporterName, setReporterName] = useState<string>('');
  const [reporterEmail, setReporterEmail] = useState<string>('');
  const [details, setDetails] = useState<string>('');
  const [formError, setFormError] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [receipt, setReceipt] = useState<SubmittedReportReceipt | null>(null);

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

  const openReportModal = () => {
    setFormError('');
    setReceipt(null);
    setIsReportOpen(true);
  };

  const closeReportModal = () => {
    if (submitting) return;
    setIsReportOpen(false);
    setFormError('');
  };

  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    const cleanName = reporterName.trim();
    const cleanEmail = reporterEmail.trim().toLowerCase();
    const cleanDetails = details.trim();

    if (cleanName.length < 2) {
      setFormError('Please enter your full name.');
      return;
    }
    if (!EMAIL_REGEX.test(cleanEmail)) {
      setFormError('Please enter a valid email address so our team can respond.');
      return;
    }
    if (cleanDetails.length < 10) {
      setFormError('Please provide at least 10 characters describing the issue.');
      return;
    }

    setSubmitting(true);
    setFormError('');

    try {
      const { data, error } = await supabase.rpc('submit_authenticity_report', {
        p_product_id: record?.id != null ? String(record.id) : query.id || null,
        p_sku: resolvedSku,
        p_verify_url: query.fullUrl || null,
        p_issue_category: issueCategory,
        p_reporter_name: cleanName,
        p_reporter_email: cleanEmail,
        p_details: cleanDetails,
      });

      if (error) {
        throw error;
      }

      const row = Array.isArray(data) ? data[0] : data;
      setReceipt({
        reference_code: row?.reference_code || 'RPT-PENDING',
        status: row?.status || 'OPEN',
        reporter_name: cleanName,
        reporter_email: cleanEmail,
        sku: resolvedSku,
      });

      setDetails('');
    } catch (err: any) {
      setFormError(
        err?.message || 'Unable to submit your report right now. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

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
      <div
        style={{
          width: '100%',
          maxWidth: '420px',
          backgroundColor: '#111114',
          border: '1px solid #27272a',
          borderRadius: '14px',
          padding: '22px 20px',
          boxSizing: 'border-box',
          display: 'flex',
          flexDirection: 'column',
          gap: '16px',
        }}
      >
        {/* Header: NOMAD + VERIFIED (plain text) + Date below */}
        <div
          style={{
            borderBottom: '1px solid #27272a',
            paddingBottom: '12px',
            display: 'flex',
            flexDirection: 'column',
            gap: '5px',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'baseline',
              justifyContent: 'space-between',
              gap: '12px',
            }}
          >
            <span
              style={{
                fontSize: '17px',
                fontWeight: 800,
                letterSpacing: '2.8px',
                textTransform: 'uppercase',
                color: '#ffffff',
              }}
            >
              NOMAD
            </span>
            {!loading && !notFound && record && (
              <span
                style={{
                  fontSize: '10px',
                  fontWeight: 500,
                  letterSpacing: '2px',
                  textTransform: 'uppercase',
                  color: '#a1a1aa',
                  whiteSpace: 'nowrap',
                }}
              >
                VERIFIED
              </span>
            )}
          </div>

          {!loading && !notFound && record && verifiedAt && (
            <span
              style={{
                fontSize: '12px',
                fontWeight: 600,
                color: '#d4d4d8',
                letterSpacing: '0.2px',
              }}
            >
              {verifiedAt}
            </span>
          )}
        </div>

        {loading ? (
          <div
            style={{
              padding: '30px 12px',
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
            <span
              style={{
                fontSize: '11px',
                fontWeight: 600,
                letterSpacing: '1.2px',
                textTransform: 'uppercase',
                color: '#f87171',
              }}
            >
              RECORD NOT FOUND
            </span>
            <div style={{ fontSize: '14px', fontWeight: 600, color: '#ffffff' }}>
              No official passport entry matched this code
            </div>
            <div style={{ fontSize: '12px', color: '#a1a1aa' }}>
              Reference:{' '}
              <span
                style={{
                  fontFamily: 'monospace',
                  color: '#e4e4e7',
                  whiteSpace: 'nowrap',
                }}
              >
                {resolvedSku}
              </span>
            </div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {/* SKU - single line */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
              <span
                style={{
                  fontSize: '10px',
                  fontFamily: 'monospace',
                  color: '#a1a1aa',
                  letterSpacing: '1.1px',
                  textTransform: 'uppercase',
                }}
              >
                REFERENCE
              </span>
              <span
                style={{
                  fontSize: '12px',
                  fontFamily: 'monospace',
                  fontWeight: 700,
                  color: '#f4f4f5',
                  whiteSpace: 'nowrap',
                  overflowX: 'auto',
                }}
              >
                {record.sku || resolvedSku}
              </span>
            </div>

            {/* ORIGIN - full width below SKU */}
            {originValue && (
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '3px',
                  borderTop: '1px solid #1f1f23',
                  paddingTop: '11px',
                }}
              >
                <span
                  style={{
                    fontSize: '10px',
                    fontFamily: 'monospace',
                    color: '#a1a1aa',
                    letterSpacing: '1.1px',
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

            {/* MATERIAL */}
            {materialValue && (
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '3px',
                  borderTop: '1px solid #1f1f23',
                  paddingTop: '11px',
                }}
              >
                <span
                  style={{
                    fontSize: '10px',
                    fontFamily: 'monospace',
                    color: '#a1a1aa',
                    letterSpacing: '1.1px',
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

            {/* CARE */}
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '3px',
                borderTop: '1px solid #1f1f23',
                paddingTop: '11px',
              }}
            >
              <span
                style={{
                  fontSize: '10px',
                  fontFamily: 'monospace',
                  color: '#a1a1aa',
                  letterSpacing: '1.1px',
                  textTransform: 'uppercase',
                }}
              >
                CARE
              </span>
              <span style={{ fontSize: '12px', color: '#d4d4d8', lineHeight: 1.55 }}>
                {careValue ||
                  'Specialist garment care recommended. Store on contoured support away from direct heat, humidity, and harsh light.'}
              </span>
            </div>

            {/* Full-width compact REPORT button */}
            <button
              type="button"
              onClick={openReportModal}
              style={{
                width: '100%',
                marginTop: '4px',
                padding: '10px 14px',
                borderRadius: '8px',
                border: '1px solid #3f3f46',
                backgroundColor: '#18181b',
                color: '#f4f4f5',
                fontSize: '11px',
                fontWeight: 600,
                letterSpacing: '1.4px',
                textTransform: 'uppercase',
                cursor: 'pointer',
              }}
            >
              REPORT ISSUE
            </button>
          </div>
        )}

        {/* Footer */}
        <div
          style={{
            borderTop: '1px solid #27272a',
            paddingTop: '12px',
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

      {/* Report Modal */}
      {isReportOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Report Authenticity Issue"
          onClick={closeReportModal}
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.72)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
            zIndex: 50,
            boxSizing: 'border-box',
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: '420px',
              backgroundColor: '#111114',
              border: '1px solid #27272a',
              borderRadius: '14px',
              padding: '20px',
              boxSizing: 'border-box',
              display: 'flex',
              flexDirection: 'column',
              gap: '14px',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                borderBottom: '1px solid #27272a',
                paddingBottom: '10px',
              }}
            >
              <div>
                <div style={{ fontSize: '14px', fontWeight: 700, color: '#ffffff' }}>
                  {receipt ? 'Report Received' : 'Report Issue'}
                </div>
                <div style={{ fontSize: '11px', fontFamily: 'monospace', color: '#a1a1aa' }}>
                  SKU: {resolvedSku}
                </div>
              </div>
              <button
                type="button"
                onClick={closeReportModal}
                disabled={submitting}
                style={{
                  background: 'transparent',
                  border: '1px solid #27272a',
                  borderRadius: '6px',
                  color: '#d4d4d8',
                  fontSize: '11px',
                  padding: '4px 9px',
                  cursor: 'pointer',
                }}
              >
                Close
              </button>
            </div>

            {receipt ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div
                  style={{
                    padding: '12px',
                    borderRadius: '10px',
                    backgroundColor: 'rgba(34, 197, 94, 0.1)',
                    border: '1px solid rgba(34, 197, 94, 0.3)',
                    fontSize: '12px',
                    color: '#e4e4e7',
                    lineHeight: 1.6,
                  }}
                >
                  Thank you, <strong>{receipt.reporter_name}</strong>. Your authenticity report for{' '}
                  <span style={{ fontFamily: 'monospace' }}>{receipt.sku}</span> has been recorded.
                  Our team will review it and contact you at{' '}
                  <strong>{receipt.reporter_email}</strong> if follow-up is required.
                </div>

                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '10px 12px',
                    borderRadius: '8px',
                    backgroundColor: '#18181b',
                    border: '1px solid #27272a',
                    fontSize: '11px',
                  }}
                >
                  <span style={{ color: '#a1a1aa' }}>Reference Code</span>
                  <span style={{ fontFamily: 'monospace', fontWeight: 700, color: '#ffffff' }}>
                    {receipt.reference_code}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={closeReportModal}
                  style={{
                    width: '100%',
                    padding: '10px',
                    borderRadius: '8px',
                    border: 'none',
                    backgroundColor: '#f4f4f5',
                    color: '#09090b',
                    fontSize: '12px',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  Done
                </button>
              </div>
            ) : (
              <form
                onSubmit={handleSubmitReport}
                style={{ display: 'flex', flexDirection: 'column', gap: '11px' }}
              >
                <label style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <span style={{ fontSize: '11px', color: '#d4d4d8' }}>Full Name *</span>
                  <input
                    type="text"
                    required
                    value={reporterName}
                    onChange={(e) => setReporterName(e.target.value)}
                    placeholder="Your full name"
                    style={{
                      padding: '9px 11px',
                      borderRadius: '8px',
                      border: '1px solid #27272a',
                      backgroundColor: '#18181b',
                      color: '#ffffff',
                      fontSize: '13px',
                      outline: 'none',
                    }}
                  />
                </label>

                <label style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <span style={{ fontSize: '11px', color: '#d4d4d8' }}>Email Address *</span>
                  <input
                    type="email"
                    required
                    value={reporterEmail}
                    onChange={(e) => setReporterEmail(e.target.value)}
                    placeholder="name@example.com"
                    style={{
                      padding: '9px 11px',
                      borderRadius: '8px',
                      border: '1px solid #27272a',
                      backgroundColor: '#18181b',
                      color: '#ffffff',
                      fontSize: '13px',
                      outline: 'none',
                    }}
                  />
                </label>

                <label style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <span style={{ fontSize: '11px', color: '#d4d4d8' }}>Issue Type</span>
                  <select
                    value={issueCategory}
                    onChange={(e) => setIssueCategory(e.target.value as IssueCategory)}
                    style={{
                      padding: '9px 11px',
                      borderRadius: '8px',
                      border: '1px solid #27272a',
                      backgroundColor: '#18181b',
                      color: '#ffffff',
                      fontSize: '13px',
                      outline: 'none',
                    }}
                  >
                    <option value="COUNTERFEIT">Authenticity / Counterfeit Concern</option>
                    <option value="WRONG_SKU">SKU / Reference Mismatch</option>
                    <option value="DAMAGED">Damaged or Tampered Packaging</option>
                    <option value="MISSING_INFO">Missing or Incorrect Details</option>
                    <option value="GENERAL">General Inquiry</option>
                  </select>
                </label>

                <label style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <span style={{ fontSize: '11px', color: '#d4d4d8' }}>Details *</span>
                  <textarea
                    required
                    rows={3}
                    value={details}
                    onChange={(e) => setDetails(e.target.value)}
                    placeholder="Describe where you purchased the piece and what discrepancy you noticed..."
                    style={{
                      padding: '9px 11px',
                      borderRadius: '8px',
                      border: '1px solid #27272a',
                      backgroundColor: '#18181b',
                      color: '#ffffff',
                      fontSize: '13px',
                      resize: 'vertical',
                      outline: 'none',
                    }}
                  />
                </label>

                {formError && (
                  <div
                    style={{
                      fontSize: '12px',
                      color: '#fca5a5',
                      backgroundColor: 'rgba(239, 68, 68, 0.12)',
                      border: '1px solid rgba(239, 68, 68, 0.3)',
                      borderRadius: '8px',
                      padding: '8px 10px',
                    }}
                  >
                    {formError}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  style={{
                    width: '100%',
                    marginTop: '2px',
                    padding: '10px 14px',
                    borderRadius: '8px',
                    border: 'none',
                    backgroundColor: '#f4f4f5',
                    color: '#09090b',
                    fontSize: '12px',
                    fontWeight: 700,
                    letterSpacing: '0.8px',
                    textTransform: 'uppercase',
                    cursor: submitting ? 'default' : 'pointer',
                  }}
                >
                  {submitting ? 'Submitting...' : 'Submit Report'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default ProductVerifyPage;
