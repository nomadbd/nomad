import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { supabase } from '@/supabaseClient';
import type {
  AuthenticityReport,
  AuthenticityReportsProps,
  ReportAuditEntry,
  ReportStatus,
} from './types';
import {
  REPORT_STATUS_META,
  ISSUE_CATEGORY_LABELS,
  formatAbsoluteDateTime,
  formatRelativeTime,
  buildReporterMailto,
} from './reportHelpers';
import { ReportDetailDrawer } from './ReportDetailDrawer';

export const AuthenticityReports: React.FC<AuthenticityReportsProps> = ({
  searchQuery = '',
  isFilterOpen = false,
  onReportsSeen,
}) => {
  const [reports, setReports] = useState<AuthenticityReport[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<'ALL' | ReportStatus>('ALL');

  const [selectedReport, setSelectedReport] = useState<AuthenticityReport | null>(null);
  const [history, setHistory] = useState<ReportAuditEntry[]>([]);
  const [loadingHistory, setLoadingHistory] = useState<boolean>(false);
  const [saving, setSaving] = useState<boolean>(false);

  const loadHistory = useCallback(async (reportId: string) => {
    setLoadingHistory(true);
    try {
      const { data, error } = await supabase
        .from('authenticity_report_logs')
        .select('*')
        .eq('report_id', reportId)
        .order('created_at', { ascending: false })
        .limit(40);

      if (!error && data) {
        setHistory(data as ReportAuditEntry[]);
      } else {
        setHistory([]);
      }
    } catch {
      setHistory([]);
    } finally {
      setLoadingHistory(false);
    }
  }, []);

  const fetchReports = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const { data, error } = await supabase
        .from('authenticity_reports')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(150);

      if (error) throw error;
      const rows = (data || []) as AuthenticityReport[];
      setReports(rows);

      const unseenIds = rows.filter((r) => !r.is_seen).map((r) => r.id);
      if (unseenIds.length > 0) {
        await supabase
          .from('authenticity_reports')
          .update({ is_seen: true, seen_at: new Date().toISOString() })
          .in('id', unseenIds);

        setReports((prev) => prev.map((r) => ({ ...r, is_seen: true })));
        onReportsSeen?.();
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to load authenticity reports.');
    } finally {
      setLoading(false);
    }
  }, [onReportsSeen]);

  useEffect(() => {
    fetchReports();

    const channel = supabase
      .channel('admin-authenticity-reports-stream')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'authenticity_reports' },
        () => {
          fetchReports();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchReports]);

  const appendAuditLog = async (entry: Omit<ReportAuditEntry, 'id' | 'created_at'>) => {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      await supabase.from('authenticity_report_logs').insert([
        {
          ...entry,
          actor_email: user?.email || null,
          actor_name: user?.user_metadata?.name || user?.email || 'Admin',
        },
      ]);
    } catch {
    }
  };

  const handleOpenReport = async (report: AuthenticityReport) => {
    setSelectedReport(report);
    await loadHistory(report.id);
  };

  const handleUpdateReport = async (
    reportId: string,
    payload: { status: ReportStatus; admin_notes: string }
  ) => {
    const existing = reports.find((r) => r.id === reportId);
    if (!existing || saving) return;

    setSaving(true);
    try {
      const { error } = await supabase
        .from('authenticity_reports')
        .update({
          status: payload.status,
          admin_notes: payload.admin_notes || null,
          resolved_at: payload.status === 'RESOLVED' ? new Date().toISOString() : null,
        })
        .eq('id', reportId);

      if (error) throw error;

      const updated: AuthenticityReport = {
        ...existing,
        status: payload.status,
        admin_notes: payload.admin_notes || null,
      };

      setReports((prev) => prev.map((r) => (r.id === reportId ? updated : r)));
      setSelectedReport(updated);

      if (existing.status !== payload.status) {
        await appendAuditLog({
          report_id: reportId,
          action: 'STATUS_CHANGED',
          from_status: existing.status,
          to_status: payload.status,
          note: payload.admin_notes || null,
        });
      } else if ((existing.admin_notes || '') !== payload.admin_notes) {
        await appendAuditLog({
          report_id: reportId,
          action: 'NOTE_UPDATED',
          from_status: existing.status,
          to_status: payload.status,
          note: payload.admin_notes || null,
        });
      }

      await loadHistory(reportId);
    } finally {
      setSaving(false);
    }
  };

  const handleTrackEmailContact = async (report: AuthenticityReport) => {
    await appendAuditLog({
      report_id: report.id,
      action: 'CONTACT_INITIATED',
      from_status: report.status,
      to_status: report.status,
      note: `Opened mail client for ${report.reporter_email}`,
    });
    if (selectedReport?.id === report.id) {
      await loadHistory(report.id);
    }
  };

  const counts = useMemo(() => {
    return {
      ALL: reports.length,
      OPEN: reports.filter((r) => r.status === 'OPEN').length,
      IN_REVIEW: reports.filter((r) => r.status === 'IN_REVIEW').length,
      RESOLVED: reports.filter((r) => r.status === 'RESOLVED').length,
      DISMISSED: reports.filter((r) => r.status === 'DISMISSED').length,
    };
  }, [reports]);

  const filteredReports = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return reports.filter((r) => {
      const matchesStatus = statusFilter === 'ALL' || r.status === statusFilter;
      const matchesSearch =
        !q ||
        r.reference_code.toLowerCase().includes(q) ||
        r.sku.toLowerCase().includes(q) ||
        r.reporter_name.toLowerCase().includes(q) ||
        r.reporter_email.toLowerCase().includes(q) ||
        (r.custom_issue_type || '').toLowerCase().includes(q) ||
        r.details.toLowerCase().includes(q);
      return matchesStatus && matchesSearch;
    });
  }, [reports, statusFilter, searchQuery]);

  return (
    <div
      style={{
        padding: '18px 16px',
        display: 'flex',
        flexDirection: 'column',
        gap: '16px',
        color: '#f4f4f5',
      }}
    >
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(110px, 1fr))',
          gap: '8px',
        }}
      >
        {(
          [
            { key: 'ALL', label: 'TOTAL' },
            { key: 'OPEN', label: 'OPEN' },
            { key: 'IN_REVIEW', label: 'IN REVIEW' },
            { key: 'RESOLVED', label: 'RESOLVED' },
            { key: 'DISMISSED', label: 'DISMISSED' },
          ] as const
        ).map((item) => {
          const active = statusFilter === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setStatusFilter(item.key)}
              style={{
                padding: '10px 12px',
                borderRadius: '10px',
                border: active ? '1px solid #52525b' : '1px solid #27272a',
                backgroundColor: active ? '#18181b' : '#111114',
                textAlign: 'left',
                cursor: 'pointer',
                display: 'flex',
                flexDirection: 'column',
                gap: '3px',
              }}
            >
              <span
                style={{
                  fontSize: '9px',
                  fontFamily: 'monospace',
                  letterSpacing: '1.4px',
                  color: active ? '#e4e4e7' : '#71717a',
                }}
              >
                {item.label}
              </span>
              <span
                style={{
                  fontSize: '16px',
                  fontFamily: 'monospace',
                  fontWeight: 700,
                  color: '#ffffff',
                }}
              >
                {counts[item.key]}
              </span>
            </button>
          );
        })}
      </div>

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '10px',
          flexWrap: 'wrap',
          borderBottom: '1px solid #27272a',
          paddingBottom: '12px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span
            style={{
              fontSize: '11px',
              fontFamily: 'monospace',
              letterSpacing: '1.6px',
              textTransform: 'uppercase',
              color: '#a1a1aa',
            }}
          >
            REGISTRY STREAM
          </span>
          <span style={{ fontSize: '11px', fontFamily: 'monospace', color: '#71717a' }}>
            {filteredReports.length} / {reports.length}
          </span>
        </div>

        <button
          type="button"
          onClick={fetchReports}
          style={{
            padding: '6px 12px',
            borderRadius: '999px',
            border: '1px solid #27272a',
            backgroundColor: '#111114',
            color: '#e4e4e7',
            fontSize: '11px',
            fontWeight: 600,
            letterSpacing: '0.8px',
            textTransform: 'uppercase',
            cursor: 'pointer',
          }}
        >
          Refresh
        </button>
      </div>

      {isFilterOpen && (
        <div
          style={{
            padding: '10px 14px',
            borderRadius: '10px',
            border: '1px solid #27272a',
            backgroundColor: '#111114',
            fontSize: '12px',
            color: '#a1a1aa',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <span>Active filter: {statusFilter.replace('_', ' ')}</span>
          <span style={{ fontFamily: 'monospace', color: '#f4f4f5' }}>
            {filteredReports.length} matches
          </span>
        </div>
      )}

      {loading ? (
        <div
          style={{
            color: '#a1a1aa',
            fontSize: '12px',
            fontFamily: 'monospace',
            padding: '24px 0',
            textAlign: 'center',
          }}
        >
          CONSULTING ARCHIVE...
        </div>
      ) : errorMsg ? (
        <div style={{ color: '#fca5a5', fontSize: '13px', padding: '16px 0' }}>{errorMsg}</div>
      ) : filteredReports.length === 0 ? (
        <div style={{ color: '#71717a', fontSize: '13px', padding: '20px 0' }}>
          No authenticity reports match the current filter.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {filteredReports.map((report) => {
            const meta = REPORT_STATUS_META[report.status] || REPORT_STATUS_META.OPEN;
            const issueLabel =
              report.custom_issue_type?.trim() ||
              ISSUE_CATEGORY_LABELS[report.issue_category] ||
              report.issue_category;

            return (
              <div
                key={report.id}
                style={{
                  border: '1px solid #27272a',
                  borderRadius: '14px',
                  padding: '16px',
                  backgroundColor: '#111114',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    gap: '10px',
                    flexWrap: 'wrap',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <span
                      style={{
                        fontFamily: 'monospace',
                        fontWeight: 700,
                        fontSize: '13px',
                        color: '#ffffff',
                        letterSpacing: '0.4px',
                      }}
                    >
                      {report.reference_code}
                    </span>
                    <span
                      style={{
                        fontFamily: 'monospace',
                        fontSize: '11px',
                        color: '#a1a1aa',
                        padding: '2px 7px',
                        borderRadius: '6px',
                        backgroundColor: '#18181b',
                        border: '1px solid #27272a',
                      }}
                    >
                      {report.sku}
                    </span>
                    <span
                      style={{
                        padding: '3px 9px',
                        borderRadius: '999px',
                        fontSize: '10px',
                        fontWeight: 700,
                        letterSpacing: '0.9px',
                        textTransform: 'uppercase',
                        backgroundColor: meta.bg,
                        border: `1px solid ${meta.border}`,
                        color: meta.color,
                      }}
                    >
                      {meta.label}
                    </span>
                    {report.custom_issue_type?.trim() && (
                      <span
                        style={{
                          padding: '3px 8px',
                          borderRadius: '999px',
                          fontSize: '10px',
                          fontWeight: 600,
                          color: '#6ee7b7',
                          backgroundColor: 'rgba(110, 231, 183, 0.08)',
                          border: '1px solid rgba(110, 231, 183, 0.25)',
                        }}
                      >
                        Custom: {report.custom_issue_type.trim()}
                      </span>
                    )}
                  </div>

                  <span
                    style={{
                      fontSize: '11px',
                      fontFamily: 'monospace',
                      color: '#71717a',
                      whiteSpace: 'nowrap',
                    }}
                    title={formatAbsoluteDateTime(report.created_at)}
                  >
                    {formatRelativeTime(report.created_at)}
                  </span>
                </div>

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    flexWrap: 'wrap',
                    fontSize: '12px',
                    color: '#a1a1aa',
                  }}
                >
                  <span style={{ color: '#e4e4e7', fontWeight: 600 }}>
                    {report.reporter_name}
                  </span>
                  <span>·</span>
                  <span style={{ fontFamily: 'monospace', fontSize: '11px' }}>
                    {report.reporter_email}
                  </span>
                  <span>·</span>
                  <span>{issueLabel}</span>
                </div>

                <div
                  style={{
                    fontSize: '13px',
                    color: '#d4d4d8',
                    lineHeight: 1.6,
                    display: '-webkit-box',
                    WebkitLineClamp: 3,
                    WebkitBoxOrient: 'vertical',
                    overflow: 'hidden',
                  }}
                >
                  {report.details}
                </div>

                <div
                  style={{
                    display: 'flex',
                    gap: '8px',
                    flexWrap: 'wrap',
                    borderTop: '1px solid #1f1f23',
                    paddingTop: '12px',
                  }}
                >
                  <button
                    type="button"
                    onClick={() => handleOpenReport(report)}
                    style={{
                      padding: '8px 13px',
                      borderRadius: '8px',
                      border: '1px solid #27272a',
                      backgroundColor: '#18181b',
                      color: '#f4f4f5',
                      fontSize: '11px',
                      fontWeight: 600,
                      letterSpacing: '0.8px',
                      textTransform: 'uppercase',
                      cursor: 'pointer',
                    }}
                  >
                    Case File
                  </button>
                  <a
                    href={buildReporterMailto({
                      email: report.reporter_email,
                      reporterName: report.reporter_name,
                      referenceCode: report.reference_code,
                      sku: report.sku,
                    })}
                    onClick={() => handleTrackEmailContact(report)}
                    style={{
                      padding: '8px 13px',
                      borderRadius: '8px',
                      backgroundColor: '#f4f4f5',
                      color: '#09090b',
                      fontSize: '11px',
                      fontWeight: 700,
                      letterSpacing: '0.8px',
                      textTransform: 'uppercase',
                      textDecoration: 'none',
                    }}
                  >
                    Email Reporter
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ReportDetailDrawer
        report={selectedReport}
        history={history}
        loadingHistory={loadingHistory}
        saving={saving}
        onClose={() => setSelectedReport(null)}
        onUpdateReport={handleUpdateReport}
        onTrackEmailContact={handleTrackEmailContact}
      />
    </div>
  );
};

export default AuthenticityReports;
