import React, { useEffect, useMemo, useState } from 'react';
import { supabase } from '@/supabaseClient';
import { CloseIcon } from '@/components/icons';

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
  | 'GENERAL'
  | 'CUSTOM';

interface SubmittedReportReceipt {
  reference_code: string;
  status: string;
  reporter_name: string;
  reporter_email: string;
  sku: string;
}

const EMAIL_REGEX = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;

const ISSUE_PILLS: { id: IssueCategory; label: string }[] = [
  { id: 'COUNTERFEIT', label: 'Counterfeit' },
  { id: 'WRONG_SKU', label: 'Wrong SKU' },
  { id: 'DAMAGED', label: 'Damaged' },
  { id: 'MISSING_INFO', label: 'Missing Info' },
  { id: 'GENERAL', label: 'General' },
  { id: 'CUSTOM', label: 'Custom' },
];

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

  // Full-screen report sheet state
  const [isReportOpen, setIsReportOpen] = useState<boolean>(false);
  const [issueCategory, setIssueCategory] = useState<IssueCategory>('COUNTERFEIT');
  const [customIssueType, setCustomIssueType] = useState<string>('');
  const [reporterName, setReporterName] = useState<string>('');
  const [reporterEmail, setReporterEmail] = useState<string>('');
  const [details, setDetails] = useState<string>('');
  const [detailsExpanded, setDetailsExpanded] = useState<boolean>(false);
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

  useEffect(() => {
    if (!isReportOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isReportOpen]);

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

  const openReportSheet = () => {
    setFormError('');
    setReceipt(null);
    setDetailsExpanded(false);
    setIsReportOpen(true);
  };

  const closeReportSheet = () => {
    if (submitting) return;
    setIsReportOpen(false);
    setDetailsExpanded(false);
    setFormError('');
  };

  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    const cleanName = reporterName.trim();
    const cleanEmail = reporterEmail.trim().toLowerCase();
    const cleanCustomType = customIssueType.trim();
    const cleanDetails = details.trim();

    if (cleanName.length < 2) {
      setDetailsExpanded(false);
      setFormError('Please enter your full name.');
      return;
    }
    if (!EMAIL_REGEX.test(cleanEmail)) {
      setDetailsExpanded(false);
      setFormError('Please enter a valid email address.');
      return;
    }
    if (issueCategory === 'CUSTOM' && cleanCustomType.length < 2) {
      setDetailsExpanded(false);
      setFormError('Please specify the custom issue type.');
      return;
    }
    if (cleanDetails.length < 10) {
      setDetailsExpanded(true);
      setFormError('Please describe the issue in at least 10 characters.');
      return;
    }

    const rpcCategory = issueCategory === 'CUSTOM' ? 'GENERAL' : issueCategory;
    const formattedDetails =
      issueCategory === 'CUSTOM'
        ? `[Custom Issue: ${cleanCustomType}] ${cleanDetails}`
        : cleanDetails;

    setSubmitting(true);
    setFormError('');

    try {
      const { data, error } = await supabase.rpc('submit_authenticity_report', {
        p_product_id: record?.id != null ? String(record.id) : query.id || null,
        p_sku: resolvedSku,
        p_verify_url: query.fullUrl || null,
        p_issue_category: rpcCategory,
        p_reporter_name: cleanName,
        p_reporter_email: cleanEmail,
        p_details: formattedDetails,
      });

      if (error) throw error;

      const row = Array.isArray(data) ? data[0] : data;
      setReceipt({
        reference_code: row?.reference_code || 'RPT-PENDING',
        status: row?.status || 'OPEN',
        reporter_name: cleanName,
        reporter_email: cleanEmail,
        sku: resolvedSku,
      });
      setDetailsExpanded(false);
      setDetails('');
      setCustomIssueType('');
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
        {/* Header: NOMAD + VERIFIED (balanced) + Date under VERIFIED */}
        <div
          style={{
            borderBottom: '1px solid #27272a',
            paddingBottom: '12px',
            display: 'flex',
            alignItems: 'flex-start',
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
              lineHeight: 1.2,
            }}
          >
            NOMAD
          </span>

          {!loading && !notFound && record && (
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'flex-end',
                gap: '3px',
              }}
            >
              <span
                style={{
                  fontSize: '11px',
                  fontWeight: 600,
                  letterSpacing: '2.4px',
                  textTransform: 'uppercase',
                  color: '#6ee7b7',
                  whiteSpace: 'nowrap',
                  lineHeight: 1.2,
                }}
              >
                VERIFIED
              </span>
              {verifiedAt && (
                <span
                  style={{
                    fontSize: '10px',
                    fontWeight: 500,
                    color: '#71717a',
                    letterSpacing: '0.3px',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {verifiedAt}
                </span>
              )}
            </div>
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

            <button
              type="button"
              onClick={openReportSheet}
              style={{
                width: '100%',
                marginTop: '4px',
                padding: '11px 14px',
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

      {/* Full-Screen Ultra-Minimal Report View */}
      {isReportOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Report Authenticity Issue"
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: '#09090b',
            color: '#f4f4f5',
            zIndex: 60,
            display: 'flex',
            flexDirection: 'column',
            padding: '24px 20px',
            boxSizing: 'border-box',
          }}
        >
          <div
            style={{
              width: '100%',
              maxWidth: '520px',
              margin: '0 auto',
              height: '100%',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: '20px',
            }}
          >
            {/* Top Bar */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                borderBottom: '1px solid #27272a',
                paddingBottom: '14px',
              }}
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
                <span
                  style={{
                    fontSize: '13px',
                    fontWeight: 700,
                    letterSpacing: '2px',
                    textTransform: 'uppercase',
                    color: '#ffffff',
                  }}
                >
                  {receipt ? 'REPORT LOGGED' : 'REPORT ISSUE'}
                </span>
                <span
                  style={{
                    fontSize: '11px',
                    fontFamily: 'monospace',
                    color: '#71717a',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {resolvedSku}
                </span>
              </div>

              <button
                type="button"
                onClick={closeReportSheet}
                disabled={submitting}
                aria-label="Close report view"
                style={{
                  width: '34px',
                  height: '34px',
                  borderRadius: '999px',
                  border: '1px solid #27272a',
                  backgroundColor: '#111114',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: submitting ? 'default' : 'pointer',
                }}
              >
                <CloseIcon width={14} height={14} stroke="#e4e4e7" />
              </button>
            </div>

            {/* Fixed-size Content Frame (smooth switch between receipt & form) */}
            <div
              style={{
                flex: 1,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: receipt ? 'center' : 'flex-start',
                transition: 'all 220ms ease',
              }}
            >
              {receipt ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
                  <div
                    style={{
                      fontSize: '11px',
                      letterSpacing: '2px',
                      textTransform: 'uppercase',
                      color: '#6ee7b7',
                      fontWeight: 600,
                    }}
                  >
                    VERIFICATION SUBMISSION CONFIRMED
                  </div>
                  <div style={{ fontSize: '15px', lineHeight: 1.65, color: '#e4e4e7' }}>
                    Thank you, <strong style={{ color: '#ffffff' }}>{receipt.reporter_name}</strong>.
                    Your report for <span style={{ fontFamily: 'monospace' }}>{receipt.sku}</span> is
                    now with our archive team. We will reach out to{' '}
                    <span style={{ color: '#ffffff' }}>{receipt.reporter_email}</span> if follow-up is
                    needed.
                  </div>
                  <div
                    style={{
                      borderTop: '1px solid #27272a',
                      borderBottom: '1px solid #27272a',
                      padding: '14px 0',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                    }}
                  >
                    <span style={{ fontSize: '11px', color: '#71717a', letterSpacing: '1px' }}>
                      REFERENCE
                    </span>
                    <span
                      style={{
                        fontSize: '13px',
                        fontFamily: 'monospace',
                        fontWeight: 700,
                        color: '#ffffff',
                      }}
                    >
                      {receipt.reference_code}
                    </span>
                  </div>
                </div>
              ) : (
                <form
                  id="nomad-report-form"
                  onSubmit={handleSubmitReport}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    flex: 1,
                    gap: '22px',
                  }}
                >
                  {!detailsExpanded ? (
                    <>
                      {/* Name - underline only */}
                      <input
                        type="text"
                        required
                        value={reporterName}
                        onChange={(e) => setReporterName(e.target.value)}
                        placeholder="Full name"
                        style={{
                          width: '100%',
                          background: 'transparent',
                          border: 'none',
                          borderBottom: '1px solid #3f3f46',
                          padding: '12px 2px',
                          fontSize: '15px',
                          color: '#ffffff',
                          outline: 'none',
                        }}
                      />

                      {/* Email - underline only */}
                      <input
                        type="email"
                        required
                        value={reporterEmail}
                        onChange={(e) => setReporterEmail(e.target.value)}
                        placeholder="Email address"
                        style={{
                          width: '100%',
                          background: 'transparent',
                          border: 'none',
                          borderBottom: '1px solid #3f3f46',
                          padding: '12px 2px',
                          fontSize: '15px',
                          color: '#ffffff',
                          outline: 'none',
                        }}
                      />

                      {/* Horizontal scrolling pill buttons */}
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                        <div
                          style={{
                            display: 'flex',
                            gap: '8px',
                            overflowX: 'auto',
                            paddingBottom: '4px',
                            scrollbarWidth: 'none',
                          }}
                        >
                          {ISSUE_PILLS.map((pill) => {
                            const active = issueCategory === pill.id;
                            return (
                              <button
                                key={pill.id}
                                type="button"
                                onClick={() => setIssueCategory(pill.id)}
                                style={{
                                  flexShrink: 0,
                                  padding: '8px 14px',
                                  borderRadius: '999px',
                                  border: active
                                    ? '1px solid #f4f4f5'
                                    : '1px solid #27272a',
                                  backgroundColor: active ? '#f4f4f5' : '#111114',
                                  color: active ? '#09090b' : '#a1a1aa',
                                  fontSize: '12px',
                                  fontWeight: 600,
                                  whiteSpace: 'nowrap',
                                  cursor: 'pointer',
                                }}
                              >
                                {pill.label}
                              </button>
                            );
                          })}
                        </div>

                        {issueCategory === 'CUSTOM' && (
                          <input
                            type="text"
                            value={customIssueType}
                            onChange={(e) => setCustomIssueType(e.target.value)}
                            placeholder="Specify issue type"
                            style={{
                              width: '100%',
                              background: 'transparent',
                              border: 'none',
                              borderBottom: '1px solid #3f3f46',
                              padding: '10px 2px',
                              fontSize: '14px',
                              color: '#ffffff',
                              outline: 'none',
                            }}
                          />
                        )}
                      </div>

                      {/* Details header + underline */}
                      <div
                        style={{
                          flex: 1,
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '8px',
                        }}
                      >
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                          }}
                        >
                          <span
                            style={{
                              fontSize: '11px',
                              letterSpacing: '1.6px',
                              textTransform: 'uppercase',
                              color: '#a1a1aa',
                            }}
                          >
                            Details
                          </span>
                          <button
                            type="button"
                            onClick={() => setDetailsExpanded(true)}
                            style={{
                              background: 'none',
                              border: 'none',
                              color: '#71717a',
                              fontSize: '11px',
                              cursor: 'pointer',
                            }}
                          >
                            Expand
                          </button>
                        </div>

                        <textarea
                          required
                          value={details}
                          onFocus={() => setDetailsExpanded(true)}
                          onChange={(e) => setDetails(e.target.value)}
                          rows={4}
                          style={{
                            width: '100%',
                            flex: 1,
                            minHeight: '110px',
                            background: 'transparent',
                            border: 'none',
                            borderBottom: '1px solid #3f3f46',
                            padding: '8px 2px',
                            fontSize: '14px',
                            lineHeight: 1.65,
                            color: '#ffffff',
                            resize: 'none',
                            outline: 'none',
                          }}
                        />
                      </div>
                    </>
                  ) : (
                    <div
                      style={{
                        flex: 1,
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '12px',
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                        }}
                      >
                        <span
                          style={{
                            fontSize: '11px',
                            letterSpacing: '1.8px',
                            textTransform: 'uppercase',
                            color: '#e4e4e7',
                          }}
                        >
                          Details
                        </span>
                        <button
                          type="button"
                          onClick={() => setDetailsExpanded(false)}
                          style={{
                            background: 'none',
                            border: 'none',
                            color: '#a1a1aa',
                            fontSize: '12px',
                            cursor: 'pointer',
                          }}
                        >
                          Back to fields
                        </button>
                      </div>

                      <textarea
                        required
                        autoFocus
                        value={details}
                        onChange={(e) => setDetails(e.target.value)}
                        style={{
                          width: '100%',
                          flex: 1,
                          background: 'transparent',
                          border: 'none',
                          borderBottom: '1px solid #52525b',
                          padding: '10px 2px',
                          fontSize: '15px',
                          lineHeight: 1.75,
                          color: '#ffffff',
                          resize: 'none',
                          outline: 'none',
                        }}
                      />
                    </div>
                  )}

                  {formError && (
                    <div style={{ fontSize: '12px', color: '#fca5a5' }}>{formError}</div>
                  )}
                </form>
              )}
            </div>

            {/* Bottom Action */}
            {receipt ? (
              <button
                type="button"
                onClick={closeReportSheet}
                style={{
                  width: '100%',
                  padding: '13px 16px',
                  borderRadius: '10px',
                  border: 'none',
                  backgroundColor: '#f4f4f5',
                  color: '#09090b',
                  fontSize: '12px',
                  fontWeight: 700,
                  letterSpacing: '1.5px',
                  textTransform: 'uppercase',
                  cursor: 'pointer',
                }}
              >
                Done
              </button>
            ) : (
              <button
                type="submit"
                form="nomad-report-form"
                disabled={submitting}
                style={{
                  width: '100%',
                  padding: '13px 16px',
                  borderRadius: '10px',
                  border: 'none',
                  backgroundColor: '#f4f4f5',
                  color: '#09090b',
                  fontSize: '12px',
                  fontWeight: 700,
                  letterSpacing: '1.5px',
                  textTransform: 'uppercase',
                  cursor: submitting ? 'default' : 'pointer',
                }}
              >
                {submitting ? 'Submitting...' : 'Submit Report'}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default ProductVerifyPage;
