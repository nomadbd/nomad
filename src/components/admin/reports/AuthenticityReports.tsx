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
      // Optional log table fallback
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
        r.details.toLowerCase().includes(q);
      return matchesStatus && matchesSearch;
    });
  }, [reports, statusFilter, searchQuery]);

  return (
    <div style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
      {/* Filter Bar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '10px',
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
          {(['ALL', 'OPEN', 'IN_REVIEW', 'RESOLVED', 'DISMISSED'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              style={{
                padding: '6px 11px',
                borderRadius: '7px',
                border: '1px solid #27272a',
                backgroundColor: statusFilter === st ? '#f4f4f5' : '#141417',
                color: statusFilter === st ? '#09090b' : '#d4d4d8',
                fontSize: '11px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              {st.replace('_', ' ')}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={fetchReports}
          style={{
            padding: '6px 12px',
            borderRadius: '7px',
            border: '1px solid #27272a',
            backgroundColor: '#18181b',
            color: '#e4e4e7',
            fontSize: '11px',
            cursor: 'pointer',
          }}
        >
          Refresh
        </button>
      </div>

      {isFilterOpen && (
        <div
          style={{
            padding: '10px 12px',
            borderRadius: '8px',
            border: '1px solid #27272a',
            backgroundColor: '#141417',
            fontSize: '12px',
            color: '#a1a1aa',
          }}
        >
          Showing <strong style={{ color: '#fff' }}>{filteredReports.length}</strong> of{' '}
          <strong style={{ color: '#fff' }}>{reports.length}</strong> authenticity reports.
        </div>
      )}

      {loading ? (
        <div style={{ color: '#a1a1aa', fontSize: '13px', padding: '16px 0' }}>
          Loading authenticity reports...
        </div>
      ) : errorMsg ? (
        <div style={{ color: '#fca5a5', fontSize: '13px', padding: '16px 0' }}>{errorMsg}</div>
      ) : filteredReports.length === 0 ? (
        <div style={{ color: '#a1a1aa', fontSize: '13px', padding: '16px 0' }}>
          No authenticity reports match the current filter.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {filteredReports.map((report) => {
            const meta = REPORT_STATUS_META[report.status] || REPORT_STATUS_META.OPEN;
            return (
              <div
                key={report.id}
                style={{
                  border: '1px solid #27272a',
                  borderRadius: '12px',
                  padding: '14px',
                  backgroundColor: '#111114',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '8px',
                    flexWrap: 'wrap',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <span style={{ fontFamily: 'monospace', fontWeight: 700, fontSize: '13px', color: '#fff' }}>
                      {report.reference_code}
                    </span>
                    <span style={{ fontFamily: 'monospace', fontSize: '12px', color: '#a1a1aa' }}>
                      {report.sku}
                    </span>
                    <span
                      style={{
                        padding: '3px 8px',
                        borderRadius: '999px',
                        fontSize: '10px',
                        fontWeight: 700,
                        backgroundColor: meta.bg,
                        border: `1px solid ${meta.border}`,
                        color: meta.color,
                      }}
                    >
                      {meta.label}
                    </span>
                  </div>

                  <span style={{ fontSize: '11px', color: '#a1a1aa' }}>
                    {formatRelativeTime(report.created_at)} · {formatAbsoluteDateTime(report.created_at)}
                  </span>
                </div>

                <div style={{ fontSize: '12px', color: '#d4d4d8' }}>
                  <strong>{report.reporter_name}</strong> ({report.reporter_email}) ·{' '}
                  {ISSUE_CATEGORY_LABELS[report.issue_category] || report.issue_category}
                </div>

                <div style={{ fontSize: '13px', color: '#f4f4f5', lineHeight: 1.5 }}>
                  {report.details}
                </div>

                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', paddingTop: '2px' }}>
                  <button
                    type="button"
                    onClick={() => handleOpenReport(report)}
                    style={{
                      padding: '7px 12px',
                      borderRadius: '7px',
                      border: '1px solid #3f3f46',
                      backgroundColor: '#18181b',
                      color: '#ffffff',
                      fontSize: '12px',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    Manage & History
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
                      padding: '7px 12px',
                      borderRadius: '7px',
                      backgroundColor: '#f4f4f5',
                      color: '#09090b',
                      fontSize: '12px',
                      fontWeight: 700,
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
