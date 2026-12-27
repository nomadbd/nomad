import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { supabase } from '@/supabaseClient';
import { CloseIcon, EmailIcon, HistoryIcon } from '@/components/icons';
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

interface ActorProfile {
  full_name?: string | null;
  role?: string | null;
  title?: string | null;
  avatar_url?: string | null;
}

interface EnrichedAuditEntry extends ReportAuditEntry {
  actor_role?: string | null;
  actor_avatar_url?: string | null;
}

const DETAILS_LIMIT = 180;

export const AuthenticityReports: React.FC<AuthenticityReportsProps> = ({
  searchQuery = '',
  isFilterOpen = false,
  onReportsSeen,
}) => {
  const [reports, setReports] = useState<AuthenticityReport[]>([]);
  const [initialLoading, setInitialLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'UNSEEN' | ReportStatus>('ALL');
  const [newIncomingCount, setNewIncomingCount] = useState<number>(0);

  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [historyReport, setHistoryReport] = useState<AuthenticityReport | null>(null);
  const [historyEntries, setHistoryEntries] = useState<EnrichedAuditEntry[]>([]);
  const [loadingHistory, setLoadingHistory] = useState<boolean>(false);

  const [selectedReport, setSelectedReport] = useState<AuthenticityReport | null>(null);
  const [saving, setSaving] = useState<boolean>(false);

  const enrichLogsWithProfiles = useCallback(
    async (logs: ReportAuditEntry[]): Promise<EnrichedAuditEntry[]> => {
      if (!logs.length) return [];

      const emails = Array.from(
        new Set(logs.map((l) => l.actor_email).filter(Boolean) as string[])
      );

      let profileMap: Record<string, ActorProfile> = {};
      if (emails.length > 0) {
        try {
          const { data } = await supabase
            .from('profiles')
            .select('email, full_name, role, title, avatar_url')
            .in('email', emails);

          if (Array.isArray(data)) {
            for (const row of data as Array<ActorProfile & { email?: string }>) {
              if (row.email) {
                profileMap[row.email.toLowerCase()] = row;
              }
            }
          }
        } catch {
          profileMap = {};
        }
      }

      return logs.map((item) => {
        const key = (item.actor_email || '').toLowerCase();
        const profile = profileMap[key];
        return {
          ...item,
          actor_name: profile?.full_name || item.actor_name || item.actor_email || 'Admin',
          actor_role: profile?.role || profile?.title || 'Staff',
          actor_avatar_url: profile?.avatar_url || null,
        };
      });
    },
    []
  );

  const fetchReports = useCallback(
    async (options?: { silent?: boolean; detectNew?: boolean }) => {
      if (!options?.silent) {
        setInitialLoading(true);
      }
      setErrorMsg(null);

      try {
        const { data, error } = await supabase
          .from('authenticity_reports')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(150);

        if (error) throw error;
        const rows = (data || []) as AuthenticityReport[];

        if (options?.detectNew) {
          setReports((prev) => {
            const prevIds = new Set(prev.map((r) => r.id));
            const added = rows.filter((r) => !prevIds.has(r.id)).length;
            if (added > 0) {
              setNewIncomingCount((c) => c + added);
            }
            return rows;
          });
        } else {
          setReports(rows);
        }
      } catch (err: any) {
        setErrorMsg(err?.message || 'Failed to load authenticity reports.');
      } finally {
        setInitialLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    fetchReports({ silent: false });

    const channel = supabase
      .channel('admin-authenticity-reports-stream')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'authenticity_reports' },
        () => {
          fetchReports({ silent: true, detectNew: true });
        }
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'authenticity_reports' },
        () => {
          fetchReports({ silent: true, detectNew: false });
        }
      )
      .subscribe();

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        fetchReports({ silent: true, detectNew: true });
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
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

  const markReportAsSeen = async (report: AuthenticityReport) => {
    if (report.is_seen) return report;

    const nowIso = new Date().toISOString();
    const updated: AuthenticityReport = {
      ...report,
      is_seen: true,
      seen_at: nowIso,
    };

    setReports((prev) => prev.map((r) => (r.id === report.id ? updated : r)));
    onReportsSeen?.();

    try {
      await supabase
        .from('authenticity_reports')
        .update({ is_seen: true, seen_at: nowIso })
        .eq('id', report.id);

      await appendAuditLog({
        report_id: report.id,
        action: 'SEEN',
        from_status: report.status,
        to_status: report.status,
        note: 'Opened report card',
      });
    } catch {
    }

    return updated;
  };

  const handleToggleHistory = async (report: AuthenticityReport) => {
    if (historyReport?.id === report.id) {
      setHistoryReport(null);
      setHistoryEntries([]);
      return;
    }

    const seenReport = await markReportAsSeen(report);
    setHistoryReport(seenReport);
    setLoadingHistory(true);

    try {
      const { data, error } = await supabase
        .from('authenticity_report_logs')
        .select('*')
        .eq('report_id', report.id)
        .order('created_at', { ascending: false })
        .limit(40);

      if (!error && Array.isArray(data)) {
        const enriched = await enrichLogsWithProfiles(data as ReportAuditEntry[]);
        setHistoryEntries(enriched);
      } else {
        setHistoryEntries([]);
      }
    } catch {
      setHistoryEntries([]);
    } finally {
      setLoadingHistory(false);
    }
  };

  const handleOpenCaseFile = async (report: AuthenticityReport) => {
    const seenReport = await markReportAsSeen(report);
    setSelectedReport(seenReport);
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

      if (historyReport?.id === reportId) {
        setHistoryReport(updated);
        const { data } = await supabase
          .from('authenticity_report_logs')
          .select('*')
          .eq('report_id', reportId)
          .order('created_at', { ascending: false })
          .limit(40);

        if (Array.isArray(data)) {
          setHistoryEntries(await enrichLogsWithProfiles(data as ReportAuditEntry[]));
        }
      }
    } finally {
      setSaving(false);
    }
  };

  const handleTrackEmailContact = async (report: AuthenticityReport) => {
    await markReportAsSeen(report);
    await appendAuditLog({
      report_id: report.id,
      action: 'CONTACT_INITIATED',
      from_status: report.status,
      to_status: report.status,
      note: `Opened mail client for ${report.reporter_email}`,
    });
  };

  const sortedAndFiltered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const filtered = reports.filter((r) => {
      const matchesStatus =
        statusFilter === 'ALL' ||
        (statusFilter === 'UNSEEN' ? !r.is_seen : r.status === statusFilter);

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

    return [...filtered].sort((a, b) => {
      if (!a.is_seen && b.is_seen) return -1;
      if (a.is_seen && !b.is_seen) return 1;
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    });
  }, [reports, statusFilter, searchQuery]);

  const unseenTotal = useMemo(
    () => reports.filter((r) => !r.is_seen).length,
    [reports]
  );

  return (
    <div
      style={{
        width: '100%',
        display: 'flex',
        flexDirection: 'column',
        backgroundColor: '#09090b',
        color: '#f4f4f5',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '8px',
          padding: '10px 14px',
          borderBottom: '1px solid #1f1f23',
          overflowX: 'auto',
          scrollbarWidth: 'none',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          {(
            [
              { key: 'ALL', label: `All (${reports.length})` },
              { key: 'UNSEEN', label: `Unseen (${unseenTotal})` },
              { key: 'OPEN', label: 'Open' },
              { key: 'IN_REVIEW', label: 'Review' },
              { key: 'RESOLVED', label: 'Resolved' },
            ] as const
          ).map((tab) => {
            const active = statusFilter === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setStatusFilter(tab.key)}
                style={{
                  flexShrink: 0,
                  padding: '5px 10px',
                  borderRadius: '999px',
                  border: active ? '1px solid #f4f4f5' : '1px solid #27272a',
                  backgroundColor: active ? '#f4f4f5' : '#111114',
                  color: active ? '#09090b' : '#a1a1aa',
                  fontSize: '11px',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {newIncomingCount > 0 && (
          <button
            type="button"
            onClick={() => setNewIncomingCount(0)}
            style={{
              flexShrink: 0,
              padding: '4px 10px',
              borderRadius: '999px',
              border: '1px solid rgba(248, 113, 113, 0.5)',
              backgroundColor: 'rgba(127, 29, 29, 0.35)',
              color: '#fca5a5',
              fontSize: '10px',
              fontWeight: 700,
              letterSpacing: '0.8px',
              textTransform: 'uppercase',
              cursor: 'pointer',
            }}
          >
            +{newIncomingCount} New
          </button>
        )}
      </div>

      {isFilterOpen && (
        <div
          style={{
            padding: '8px 14px',
            borderBottom: '1px solid #1f1f23',
            fontSize: '11px',
            fontFamily: 'monospace',
            color: '#a1a1aa',
            display: 'flex',
            justifyContent: 'space-between',
          }}
        >
          <span>UNSEEN PINNED TOP</span>
          <span>{sortedAndFiltered.length} ITEMS</span>
        </div>
      )}

      {initialLoading ? (
        <div
          style={{
            padding: '28px 16px',
            textAlign: 'center',
            fontSize: '12px',
            fontFamily: 'monospace',
            color: '#71717a',
          }}
        >
          LOADING ARCHIVE...
        </div>
      ) : errorMsg ? (
        <div style={{ padding: '18px 14px', fontSize: '13px', color: '#fca5a5' }}>
          {errorMsg}
        </div>
      ) : sortedAndFiltered.length === 0 ? (
        <div style={{ padding: '24px 14px', fontSize: '13px', color: '#71717a' }}>
          No authenticity reports found.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', width: '100%' }}>
          {sortedAndFiltered.map((report) => {
            const meta = REPORT_STATUS_META[report.status] || REPORT_STATUS_META.OPEN;
            const issueLabel =
              report.custom_issue_type?.trim() ||
              ISSUE_CATEGORY_LABELS[report.issue_category] ||
              report.issue_category;
            const isExpanded = Boolean(expandedIds[report.id]);
            const isLong = report.details.length > DETAILS_LIMIT;
            const displayDetails =
              isExpanded || !isLong
                ? report.details
                : `${report.details.slice(0, DETAILS_LIMIT).trimEnd()}...`;
            const isHistoryOpen = historyReport?.id === report.id;
            const isUnseen = !report.is_seen;

            return (
              <article
                key={report.id}
                style={{
                  width: '100%',
                  boxSizing: 'border-box',
                  backgroundColor: '#111114',
                  borderBottom: '1px solid #27272a',
                  borderLeft: isUnseen ? '3px solid #ef4444' : '3px solid transparent',
                  padding: '16px 14px',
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
                    gap: '12px',
                  }}
                >
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '3px', minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <span
                        style={{
                          fontFamily: 'monospace',
                          fontWeight: 700,
                          fontSize: '13px',
                          color: '#ffffff',
                        }}
                      >
                        {report.reference_code}
                      </span>
                      {isUnseen && (
                        <span
                          style={{
                            fontSize: '9px',
                            fontWeight: 700,
                            letterSpacing: '0.8px',
                            textTransform: 'uppercase',
                            color: '#fca5a5',
                            padding: '1px 6px',
                            borderRadius: '999px',
                            border: '1px solid rgba(239, 68, 68, 0.5)',
                          }}
                        >
                          New
                        </span>
                      )}
                      <span
                        style={{
                          fontSize: '10px',
                          fontWeight: 700,
                          color: meta.color,
                          backgroundColor: meta.bg,
                          border: `1px solid ${meta.border}`,
                          padding: '1px 7px',
                          borderRadius: '999px',
                        }}
                      >
                        {meta.label}
                      </span>
                    </div>

                    <span
                      style={{
                        fontFamily: 'monospace',
                        fontSize: '11px',
                        color: '#a1a1aa',
                      }}
                    >
                      {report.sku}
                    </span>

                    <span style={{ fontSize: '11px', color: '#71717a' }}>
                      {formatRelativeTime(report.created_at)} ·{' '}
                      {formatAbsoluteDateTime(report.created_at)}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleToggleHistory(report)}
                    aria-label={isHistoryOpen ? 'Close history' : 'Open history'}
                    style={{
                      flexShrink: 0,
                      width: '34px',
                      height: '34px',
                      borderRadius: '999px',
                      border: isHistoryOpen ? '1px solid #f4f4f5' : '1px solid #27272a',
                      backgroundColor: isHistoryOpen ? '#f4f4f5' : '#18181b',
                      color: isHistoryOpen ? '#09090b' : '#f4f4f5',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'pointer',
                    }}
                  >
                    {isHistoryOpen ? (
                      <CloseIcon width={14} height={14} stroke="currentColor" color="currentColor" />
                    ) : (
                      <HistoryIcon width={15} height={15} stroke="currentColor" color="currentColor" />
                    )}
                  </button>
                </div>

                {isHistoryOpen ? (
                  <div
                    style={{
                      border: '1px solid #27272a',
                      borderRadius: '12px',
                      backgroundColor: '#09090b',
                      padding: '12px',
                      display: 'flex',
                      gap: '10px',
                      overflowX: 'auto',
                      flexDirection: 'row-reverse',
                    }}
                  >
                    {loadingHistory ? (
                      <div style={{ fontSize: '11px', fontFamily: 'monospace', color: '#71717a' }}>
                        LOADING HISTORY...
                      </div>
                    ) : historyEntries.length === 0 ? (
                      <div style={{ fontSize: '12px', color: '#71717a' }}>
                        No audit entries recorded yet.
                      </div>
                    ) : (
                      historyEntries.map((entry) => (
                        <div
                          key={entry.id}
                          style={{
                            flexShrink: 0,
                            width: '250px',
                            border: '1px solid #27272a',
                            borderRadius: '10px',
                            backgroundColor: '#111114',
                            padding: '11px',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '8px',
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            {entry.actor_avatar_url ? (
                              <img
                                src={entry.actor_avatar_url}
                                alt={entry.actor_name || 'Admin'}
                                style={{
                                  width: '28px',
                                  height: '28px',
                                  borderRadius: '999px',
                                  objectFit: 'cover',
                                  border: '1px solid #3f3f46',
                                }}
                              />
                            ) : (
                              <div
                                style={{
                                  width: '28px',
                                  height: '28px',
                                  borderRadius: '999px',
                                  backgroundColor: '#18181b',
                                  border: '1px solid #3f3f46',
                                  color: '#e4e4e7',
                                  fontSize: '11px',
                                  fontWeight: 700,
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                }}
                              >
                                {(entry.actor_name || 'A').slice(0, 1).toUpperCase()}
                              </div>
                            )}

                            <div style={{ minWidth: 0 }}>
                              <div
                                style={{
                                  fontSize: '12px',
                                  fontWeight: 600,
                                  color: '#ffffff',
                                  whiteSpace: 'nowrap',
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis',
                                }}
                              >
                                {entry.actor_name || 'Admin'}
                              </div>
                              <div style={{ fontSize: '10px', color: '#71717a' }}>
                                {entry.actor_role || 'Staff'}
                              </div>
                            </div>
                          </div>

                          <div
                            style={{
                              fontSize: '10px',
                              fontFamily: 'monospace',
                              fontWeight: 700,
                              color: '#e4e4e7',
                            }}
                          >
                            {entry.action.replace(/_/g, ' ')}
                            {entry.from_status && entry.to_status
                              ? ` · ${entry.from_status} → ${entry.to_status}`
                              : ''}
                          </div>

                          {entry.note && (
                            <div style={{ fontSize: '12px', color: '#d4d4d8', lineHeight: 1.45 }}>
                              {entry.note}
                            </div>
                          )}

                          <div style={{ fontSize: '10px', fontFamily: 'monospace', color: '#71717a' }}>
                            {formatAbsoluteDateTime(entry.created_at)}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                ) : (
                  <>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '10px',
                      }}
                    >
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', minWidth: 0 }}>
                        <span style={{ fontSize: '14px', fontWeight: 700, color: '#ffffff' }}>
                          {report.reporter_name}
                        </span>
                        <span
                          style={{
                            fontSize: '12px',
                            color: report.custom_issue_type ? '#6ee7b7' : '#a1a1aa',
                          }}
                        >
                          {issueLabel}
                        </span>
                      </div>

                      <a
                        href={buildReporterMailto({
                          email: report.reporter_email,
                          reporterName: report.reporter_name,
                          referenceCode: report.reference_code,
                          sku: report.sku,
                        })}
                        onClick={() => handleTrackEmailContact(report)}
                        aria-label={`Email ${report.reporter_name}`}
                        style={{
                          flexShrink: 0,
                          width: '34px',
                          height: '34px',
                          borderRadius: '999px',
                          border: '1px solid #27272a',
                          backgroundColor: '#f4f4f5',
                          color: '#09090b',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          textDecoration: 'none',
                        }}
                      >
                        <EmailIcon width={15} height={15} stroke="currentColor" color="currentColor" />
                      </a>
                    </div>

                    <div
                      style={{
                        fontSize: '14px',
                        color: '#f4f4f5',
                        lineHeight: 1.6,
                        whiteSpace: 'pre-wrap',
                        transition: 'all 200ms ease',
                      }}
                    >
                      {displayDetails}
                      {isLong && (
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedIds((prev) => ({
                              ...prev,
                              [report.id]: !prev[report.id],
                            }))
                          }
                          style={{
                            marginLeft: '6px',
                            background: 'none',
                            border: 'none',
                            padding: 0,
                            color: '#a1a1aa',
                            fontSize: '12px',
                            fontWeight: 600,
                            cursor: 'pointer',
                          }}
                        >
                          {isExpanded ? 'Show less' : 'See more'}
                        </button>
                      )}
                    </div>

                    {report.admin_notes && (
                      <div
                        style={{
                          marginLeft: '14px',
                          paddingLeft: '12px',
                          borderLeft: '2px solid #3f3f46',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '3px',
                        }}
                      >
                        <span
                          style={{
                            fontSize: '10px',
                            fontFamily: 'monospace',
                            letterSpacing: '1px',
                            textTransform: 'uppercase',
                            color: '#71717a',
                          }}
                        >
                          INTERNAL NOTE
                        </span>
                        <span style={{ fontSize: '13px', color: '#d4d4d8', lineHeight: 1.5 }}>
                          {report.admin_notes}
                        </span>
                      </div>
                    )}

                    <div style={{ display: 'flex', justifyContent: 'flex-start' }}>
                      <button
                        type="button"
                        onClick={() => handleOpenCaseFile(report)}
                        style={{
                          padding: '6px 12px',
                          borderRadius: '8px',
                          border: '1px solid #27272a',
                          backgroundColor: '#18181b',
                          color: '#e4e4e7',
                          fontSize: '11px',
                          fontWeight: 600,
                          cursor: 'pointer',
                        }}
                      >
                        Manage / Note
                      </button>
                    </div>
                  </>
                )}
              </article>
            );
          })}
        </div>
      )}

      <ReportDetailDrawer
        report={selectedReport}
        saving={saving}
        onClose={() => setSelectedReport(null)}
        onUpdateReport={handleUpdateReport}
        onTrackEmailContact={handleTrackEmailContact}
      />
    </div>
  );
};

export default AuthenticityReports;
