import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { supabase } from '@/supabaseClient';
import {
  CheckIcon,
  CloseIcon,
  EmailIcon,
  HistoryIcon,
  MessageIcon,
  SendIcon,
} from '@/components/icons';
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
} from './reportHelpers';

interface ProfileRow {
  id?: string;
  email?: string | null;
  name?: string | null;
  designation?: string | null;
  avatar_url?: string | null;
}

interface EnrichedAuditEntry extends ReportAuditEntry {
  actor_designation?: string | null;
  actor_avatar_url?: string | null;
}

const DETAILS_LIMIT = 180;
const STATUS_OPTIONS: ReportStatus[] = ['OPEN', 'IN_REVIEW', 'RESOLVED', 'DISMISSED'];

const buildReporterMailPayload = (report: AuthenticityReport, issueLabel: string) => {
  const recipient = (report.reporter_email || '').trim();
  const reportDate = formatAbsoluteDateTime(report.created_at);
  const statusLabel = (REPORT_STATUS_META[report.status] || REPORT_STATUS_META.OPEN).label;

  const subject = `NOMAD Authenticity Review · ${report.reference_code} (${report.sku})`;
  const body = [
    `Hello ${report.reporter_name},`,
    '',
    'We are contacting you regarding your authenticity report:',
    `Report No: ${report.reference_code}`,
    `SKU: ${report.sku}`,
    `Report Date: ${reportDate}`,
    `Issue Selected: ${issueLabel}`,
    `Status: ${statusLabel}`,
    '',
    '---',
    '',
  ].join('\n');

  const href = `mailto:${encodeURIComponent(recipient)}?subject=${encodeURIComponent(
    subject
  )}&body=${encodeURIComponent(body)}`;

  const clipboardText = `To: ${recipient}\nSubject: ${subject}\n\n${body}`;

  return { recipient, subject, body, href, clipboardText };
};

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

  const [statusEditId, setStatusEditId] = useState<string | null>(null);
  const [draftStatuses, setDraftStatuses] = useState<Record<string, ReportStatus>>({});

  const [replyOpenId, setReplyOpenId] = useState<string | null>(null);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [savingId, setSavingId] = useState<string | null>(null);

  const [emailToast, setEmailToast] = useState<Record<string, string>>({});

  const [historyReportId, setHistoryReportId] = useState<string | null>(null);
  const [historyEntries, setHistoryEntries] = useState<EnrichedAuditEntry[]>([]);
  const [loadingHistory, setLoadingHistory] = useState<boolean>(false);

  const closeAllInlineModes = useCallback(() => {
    setStatusEditId(null);
    setReplyOpenId(null);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeAllInlineModes();
        setHistoryReportId(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [closeAllInlineModes]);

  const fetchProfilesMap = useCallback(
    async (logs: ReportAuditEntry[]): Promise<Record<string, ProfileRow>> => {
      const emails = Array.from(
        new Set(logs.map((l) => l.actor_email).filter(Boolean) as string[])
      );
      if (!emails.length) return {};

      const map: Record<string, ProfileRow> = {};
      try {
        const { data } = await supabase
          .from('profiles')
          .select('id, email, name, designation, avatar_url')
          .in('email', emails);

        if (Array.isArray(data)) {
          for (const row of data as ProfileRow[]) {
            if (row.email) {
              map[row.email.toLowerCase()] = row;
            }
          }
        }
      } catch {
      }
      return map;
    },
    []
  );

  const enrichLogs = useCallback(
    async (logs: ReportAuditEntry[]): Promise<EnrichedAuditEntry[]> => {
      if (!logs.length) return [];
      const profileMap = await fetchProfilesMap(logs);

      return logs.map((item) => {
        const key = (item.actor_email || '').toLowerCase();
        const profile = profileMap[key];
        return {
          ...item,
          actor_name: profile?.name || item.actor_name || item.actor_email || 'Admin',
          actor_designation: profile?.designation || 'Staff',
          actor_avatar_url: profile?.avatar_url || null,
        };
      });
    },
    [fetchProfilesMap]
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

      let actorName = user?.user_metadata?.name || user?.email || 'Admin';
      if (user?.email) {
        const { data: profile } = await supabase
          .from('profiles')
          .select('name')
          .eq('email', user.email)
          .maybeSingle();
        if (profile?.name) {
          actorName = profile.name;
        }
      }

      await supabase.from('authenticity_report_logs').insert([
        {
          ...entry,
          actor_email: user?.email || null,
          actor_name: actorName,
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
    if (historyReportId === report.id) {
      setHistoryReportId(null);
      setHistoryEntries([]);
      return;
    }

    const seenReport = await markReportAsSeen(report);
    closeAllInlineModes();
    setHistoryReportId(seenReport.id);
    setLoadingHistory(true);

    try {
      const { data, error } = await supabase
        .from('authenticity_report_logs')
        .select('*')
        .eq('report_id', report.id)
        .order('created_at', { ascending: false })
        .limit(50);

      if (!error && Array.isArray(data)) {
        setHistoryEntries(await enrichLogs(data as ReportAuditEntry[]));
      } else {
        setHistoryEntries([]);
      }
    } catch {
      setHistoryEntries([]);
    } finally {
      setLoadingHistory(false);
    }
  };

  const handleOpenStatusEdit = async (report: AuthenticityReport) => {
    const seenReport = await markReportAsSeen(report);
    setReplyOpenId(null);
    setDraftStatuses((prev) => ({
      ...prev,
      [seenReport.id]: prev[seenReport.id] ?? seenReport.status,
    }));
    setStatusEditId(seenReport.id);
  };

  const handleSaveStatus = async (report: AuthenticityReport) => {
    if (savingId === report.id) return;
    const nextStatus = draftStatuses[report.id] ?? report.status;

    if (nextStatus === report.status) {
      setStatusEditId(null);
      return;
    }

    setSavingId(report.id);
    try {
      const nowIso = new Date().toISOString();
      const { error } = await supabase
        .from('authenticity_reports')
        .update({
          status: nextStatus,
          resolved_at: nextStatus === 'RESOLVED' ? nowIso : null,
        })
        .eq('id', report.id);

      if (error) throw error;

      const updated: AuthenticityReport = {
        ...report,
        status: nextStatus,
        resolved_at: nextStatus === 'RESOLVED' ? nowIso : null,
      };

      setReports((prev) => prev.map((r) => (r.id === report.id ? updated : r)));
      setStatusEditId(null);

      await appendAuditLog({
        report_id: report.id,
        action: 'STATUS_CHANGED',
        from_status: report.status,
        to_status: nextStatus,
        note: `Status updated to ${nextStatus}`,
      });
    } finally {
      setSavingId(null);
    }
  };

  const handleMessageAction = async (report: AuthenticityReport) => {
    const isOpen = replyOpenId === report.id;

    if (isOpen) {
      const cleanNote = (replyDrafts[report.id] || '').trim();
      if (!cleanNote) {
        setReplyOpenId(null);
        return;
      }
      if (savingId === report.id) return;

      setSavingId(report.id);
      try {
        const { error } = await supabase
          .from('authenticity_reports')
          .update({ admin_notes: cleanNote })
          .eq('id', report.id);

        if (error) throw error;

        const updated: AuthenticityReport = {
          ...report,
          admin_notes: cleanNote,
        };

        setReports((prev) => prev.map((r) => (r.id === report.id ? updated : r)));
        setReplyDrafts((prev) => ({ ...prev, [report.id]: '' }));
        setReplyOpenId(null);

        await appendAuditLog({
          report_id: report.id,
          action: 'NOTE_UPDATED',
          from_status: report.status,
          to_status: report.status,
          note: cleanNote,
        });
      } finally {
        setSavingId(null);
      }
      return;
    }

    const seenReport = await markReportAsSeen(report);
    setStatusEditId(null);
    setReplyDrafts((prev) => ({ ...prev, [seenReport.id]: '' }));
    setReplyOpenId(seenReport.id);
  };

  const handleOpenMailClient = (report: AuthenticityReport, issueLabel: string) => {
    const { recipient, href, clipboardText } = buildReporterMailPayload(report, issueLabel);

    void markReportAsSeen(report);
    void appendAuditLog({
      report_id: report.id,
      action: 'CONTACT_INITIATED',
      from_status: report.status,
      to_status: report.status,
      note: `Opened mail client for ${recipient || 'unknown'} (${report.reference_code}, ${issueLabel})`,
    });

    if (!recipient) {
      setEmailToast((prev) => ({ ...prev, [report.id]: 'No email address' }));
      return;
    }

    window.location.href = href;

    window.setTimeout(() => {
      if (document.hasFocus() && navigator.clipboard?.writeText) {
        void navigator.clipboard.writeText(clipboardText);
        setEmailToast((prev) => ({ ...prev, [report.id]: 'Mail draft copied' }));
        window.setTimeout(() => {
          setEmailToast((prev) => ({ ...prev, [report.id]: '' }));
        }, 2500);
      }
    }, 800);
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
              border: '1px solid rgba(239, 68, 68, 0.6)',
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
            const isHistoryOpen = historyReportId === report.id;
            const isStatusEditing = statusEditId === report.id;
            const isReplyOpen = replyOpenId === report.id;
            const isUnseen = !report.is_seen;
            const activeDraftStatus = draftStatuses[report.id] ?? report.status;
            const draftNote = replyDrafts[report.id] ?? '';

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
                      flexDirection: 'row',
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
                                  width: '30px',
                                  height: '30px',
                                  borderRadius: '999px',
                                  objectFit: 'cover',
                                  border: '1px solid #3f3f46',
                                }}
                              />
                            ) : (
                              <div
                                style={{
                                  width: '30px',
                                  height: '30px',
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
                                {entry.actor_designation || 'Staff'}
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
                            {entry.action === 'SEEN'
                              ? 'OPENED REPORT'
                              : entry.action.replace(/_/g, ' ')}
                            {entry.from_status && entry.to_status && entry.action !== 'SEEN'
                              ? ` · ${entry.from_status} → ${entry.to_status}`
                              : ''}
                          </div>

                          {entry.note && (
                            <div
                              style={{
                                fontSize: '12px',
                                color: '#d4d4d8',
                                lineHeight: 1.5,
                                whiteSpace: 'pre-wrap',
                              }}
                            >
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

                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '4px' }}>
                        <button
                          type="button"
                          onClick={() => handleOpenMailClient(report, issueLabel)}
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
                            cursor: 'pointer',
                          }}
                        >
                          <EmailIcon width={15} height={15} stroke="currentColor" color="currentColor" />
                        </button>

                        {emailToast[report.id] && (
                          <span style={{ fontSize: '10px', fontFamily: 'monospace', color: '#a1a1aa' }}>
                            {emailToast[report.id]}
                          </span>
                        )}
                      </div>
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

                    {report.admin_notes && !isReplyOpen && (
                      <div
                        style={{
                          marginLeft: '14px',
                          paddingLeft: '12px',
                          borderLeft: '2px solid #3f3f46',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '2px',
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
                          LATEST NOTE
                        </span>
                        <span
                          style={{
                            fontSize: '13px',
                            color: '#d4d4d8',
                            lineHeight: 1.55,
                            whiteSpace: 'pre-wrap',
                          }}
                        >
                          {report.admin_notes}
                        </span>
                      </div>
                    )}

                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'flex-end',
                        justifyContent: 'space-between',
                        gap: '8px',
                        paddingTop: '2px',
                      }}
                    >
                      <div
                        style={{
                          flex: 1,
                          minWidth: 0,
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px',
                          overflowX: isStatusEditing ? 'auto' : 'visible',
                          scrollbarWidth: 'none',
                        }}
                      >
                        {isReplyOpen ? (
                          <textarea
                            rows={2}
                            autoFocus
                            value={draftNote}
                            onChange={(e) =>
                              setReplyDrafts((prev) => ({
                                ...prev,
                                [report.id]: e.target.value,
                              }))
                            }
                            placeholder="Add new comment / note (Enter for new line)..."
                            style={{
                              width: '100%',
                              background: 'transparent',
                              border: 'none',
                              borderBottom: '1px solid #52525b',
                              padding: '5px 2px',
                              fontSize: '13px',
                              lineHeight: 1.5,
                              color: '#ffffff',
                              resize: 'vertical',
                              outline: 'none',
                            }}
                          />
                        ) : isStatusEditing ? (
                          STATUS_OPTIONS.map((st) => {
                            const selected = activeDraftStatus === st;
                            const stMeta = REPORT_STATUS_META[st] || REPORT_STATUS_META.OPEN;
                            return (
                              <button
                                key={st}
                                type="button"
                                onClick={() =>
                                  setDraftStatuses((prev) => ({
                                    ...prev,
                                    [report.id]: st,
                                  }))
                                }
                                style={{
                                  flexShrink: 0,
                                  padding: '4px 9px',
                                  borderRadius: '999px',
                                  border: selected ? '1px solid #f4f4f5' : '1px solid #27272a',
                                  backgroundColor: selected ? stMeta.bg : '#09090b',
                                  color: selected ? stMeta.color : '#a1a1aa',
                                  fontSize: '10px',
                                  fontWeight: 700,
                                  letterSpacing: '0.6px',
                                  textTransform: 'uppercase',
                                  cursor: 'pointer',
                                }}
                              >
                                {stMeta.label}
                              </button>
                            );
                          })
                        ) : null}
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
                        {isReplyOpen ? (
                          <>
                            <button
                              type="button"
                              onClick={() => setReplyOpenId(null)}
                              aria-label="Cancel note"
                              style={{
                                width: '28px',
                                height: '28px',
                                borderRadius: '999px',
                                border: '1px solid #27272a',
                                backgroundColor: 'transparent',
                                color: '#a1a1aa',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                cursor: 'pointer',
                              }}
                            >
                              <CloseIcon width={12} height={12} stroke="currentColor" color="currentColor" />
                            </button>
                            <button
                              type="button"
                              disabled={savingId === report.id}
                              onClick={() => handleMessageAction(report)}
                              aria-label="Send note"
                              style={{
                                width: '32px',
                                height: '32px',
                                borderRadius: '999px',
                                border: 'none',
                                backgroundColor: '#f4f4f5',
                                color: '#09090b',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                cursor: 'pointer',
                              }}
                            >
                              <SendIcon width={14} height={14} stroke="currentColor" color="currentColor" />
                            </button>
                          </>
                        ) : isStatusEditing ? (
                          <>
                            <button
                              type="button"
                              onClick={() => setStatusEditId(null)}
                              aria-label="Cancel status change"
                              style={{
                                width: '28px',
                                height: '28px',
                                borderRadius: '999px',
                                border: '1px solid #27272a',
                                backgroundColor: 'transparent',
                                color: '#a1a1aa',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                cursor: 'pointer',
                              }}
                            >
                              <CloseIcon width={12} height={12} stroke="currentColor" color="currentColor" />
                            </button>
                            <button
                              type="button"
                              disabled={savingId === report.id}
                              onClick={() => handleSaveStatus(report)}
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '5px',
                                padding: '6px 11px',
                                borderRadius: '999px',
                                border: 'none',
                                backgroundColor: '#f4f4f5',
                                color: '#09090b',
                                fontSize: '10px',
                                fontWeight: 700,
                                letterSpacing: '0.8px',
                                textTransform: 'uppercase',
                                cursor: 'pointer',
                              }}
                            >
                              <CheckIcon width={12} height={12} stroke="currentColor" color="currentColor" />
                              <span>{savingId === report.id ? 'Saving' : 'Save'}</span>
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => handleOpenStatusEdit(report)}
                              aria-label={`Change status from ${meta.label}`}
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '6px',
                                padding: '5px 10px',
                                borderRadius: '999px',
                                border: `1px solid ${meta.border}`,
                                backgroundColor: meta.bg,
                                color: meta.color,
                                fontSize: '10px',
                                fontWeight: 700,
                                letterSpacing: '0.6px',
                                textTransform: 'uppercase',
                                cursor: 'pointer',
                              }}
                            >
                              <CheckIcon width={12} height={12} stroke="currentColor" color="currentColor" />
                              <span>{meta.label}</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => handleMessageAction(report)}
                              aria-label="Add new note"
                              style={{
                                width: '32px',
                                height: '32px',
                                borderRadius: '999px',
                                border: '1px solid #27272a',
                                backgroundColor: '#18181b',
                                color: '#e4e4e7',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                cursor: 'pointer',
                              }}
                            >
                              <MessageIcon width={14} height={14} stroke="currentColor" color="currentColor" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default AuthenticityReports;
