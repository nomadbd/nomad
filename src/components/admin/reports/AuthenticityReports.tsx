import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { supabase } from '@/supabaseClient';
import type {
  AuthenticityReport,
  AuthenticityReportsProps,
  EnrichedAuditEntry,
  ReportStatus,
} from './types';
import { buildReporterMailPayload } from './reportHelpers';
import {
  appendReportAuditLog,
  fetchAuthenticityReports,
  fetchEnrichedReportHistory,
  persistReportNote,
  persistReportSeen,
  persistReportStatus,
} from './reportService';
import { ReportStreamCard } from './ReportStreamCard';

const FILTER_TABS: ReadonlyArray<{ key: 'ALL' | 'UNSEEN' | ReportStatus; label: string }> = [
  { key: 'ALL', label: 'All' },
  { key: 'UNSEEN', label: 'Unseen' },
  { key: 'OPEN', label: 'Open' },
  { key: 'IN_REVIEW', label: 'Review' },
  { key: 'RESOLVED', label: 'Resolved' },
];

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

  const loadReports = useCallback(async (options?: { silent?: boolean; detectNew?: boolean }) => {
    if (!options?.silent) setInitialLoading(true);
    setErrorMsg(null);

    try {
      const rows = await fetchAuthenticityReports();
      if (options?.detectNew) {
        setReports((prev) => {
          const prevIds = new Set(prev.map((r) => r.id));
          const added = rows.filter((r) => !prevIds.has(r.id)).length;
          if (added > 0) setNewIncomingCount((c) => c + added);
          return rows;
        });
      } else {
        setReports(rows);
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to load authenticity reports.';
      setErrorMsg(message);
    } finally {
      setInitialLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadReports({ silent: false });

    const channel = supabase
      .channel('admin-authenticity-reports-stream')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'authenticity_reports' },
        () => void loadReports({ silent: true, detectNew: true })
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'authenticity_reports' },
        () => void loadReports({ silent: true, detectNew: false })
      )
      .subscribe();

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        void loadReports({ silent: true, detectNew: true });
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      void supabase.removeChannel(channel);
    };
  }, [loadReports]);

  const markReportAsSeen = useCallback(
    async (report: AuthenticityReport): Promise<AuthenticityReport> => {
      if (report.is_seen) return report;

      const nowIso = new Date().toISOString();
      const updated: AuthenticityReport = { ...report, is_seen: true, seen_at: nowIso };

      setReports((prev) => prev.map((r) => (r.id === report.id ? updated : r)));
      onReportsSeen?.();

      try {
        await persistReportSeen(report, nowIso);
      } catch {
        // Optimistic UI preserved
      }
      return updated;
    },
    [onReportsSeen]
  );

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
      const entries = await fetchEnrichedReportHistory(seenReport.id);
      setHistoryEntries(entries);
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
      await persistReportStatus(report, nextStatus, nowIso);
      setReports((prev) =>
        prev.map((r) =>
          r.id === report.id ? { ...r, status: nextStatus, resolved_at: nextStatus === 'RESOLVED' ? nowIso : null } : r
        )
      );
      setStatusEditId(null);
    } finally {
      setSavingId(null);
    }
  };

  const handleOpenReply = async (report: AuthenticityReport) => {
    const seenReport = await markReportAsSeen(report);
    setStatusEditId(null);
    setReplyDrafts((prev) => ({ ...prev, [seenReport.id]: '' }));
    setReplyOpenId(seenReport.id);
  };

  const handleSaveNote = async (report: AuthenticityReport) => {
    const cleanNote = (replyDrafts[report.id] || '').trim();
    if (!cleanNote) {
      setReplyOpenId(null);
      return;
    }
    if (savingId === report.id) return;

    setSavingId(report.id);
    try {
      await persistReportNote(report, cleanNote);
      setReports((prev) =>
        prev.map((r) => (r.id === report.id ? { ...r, admin_notes: cleanNote } : r))
      );
      setReplyDrafts((prev) => ({ ...prev, [report.id]: '' }));
      setReplyOpenId(null);
    } finally {
      setSavingId(null);
    }
  };

  const handleOpenMailClient = (report: AuthenticityReport, issueLabel: string) => {
    const { recipient, href, clipboardText } = buildReporterMailPayload(report, issueLabel);

    void markReportAsSeen(report);
    void appendReportAuditLog({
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

  const unseenTotal = useMemo(() => reports.filter((r) => !r.is_seen).length, [reports]);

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

  return (
    <div style={{ width: '100%', display: 'flex', flexDirection: 'column', backgroundColor: '#09090b', color: '#f4f4f5' }}>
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
          {FILTER_TABS.map((tab) => {
            const active = statusFilter === tab.key;
            const countSuffix =
              tab.key === 'ALL'
                ? ` (${reports.length})`
                : tab.key === 'UNSEEN'
                  ? ` (${unseenTotal})`
                  : '';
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
                {`${tab.label}${countSuffix}`}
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
        <div style={{ padding: '28px 16px', textAlign: 'center', fontSize: '12px', fontFamily: 'monospace', color: '#71717a' }}>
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
          {sortedAndFiltered.map((report) => (
            <ReportStreamCard
              key={report.id}
              report={report}
              isExpanded={Boolean(expandedIds[report.id])}
              isHistoryOpen={historyReportId === report.id}
              historyEntries={historyReportId === report.id ? historyEntries : []}
              loadingHistory={historyReportId === report.id && loadingHistory}
              isStatusEditing={statusEditId === report.id}
              activeDraftStatus={draftStatuses[report.id] ?? report.status}
              isReplyOpen={replyOpenId === report.id}
              draftNote={replyDrafts[report.id] ?? ''}
              isSaving={savingId === report.id}
              emailToast={emailToast[report.id]}
              onToggleExpand={() =>
                setExpandedIds((prev) => ({ ...prev, [report.id]: !prev[report.id] }))
              }
              onToggleHistory={() => void handleToggleHistory(report)}
              onOpenMail={(issueLabel) => handleOpenMailClient(report, issueLabel)}
              onOpenStatusEdit={() => void handleOpenStatusEdit(report)}
              onSelectDraftStatus={(status) =>
                setDraftStatuses((prev) => ({ ...prev, [report.id]: status }))
              }
              onCancelStatusEdit={() => setStatusEditId(null)}
              onSaveStatus={() => void handleSaveStatus(report)}
              onOpenReply={() => void handleOpenReply(report)}
              onChangeNote={(value) =>
                setReplyDrafts((prev) => ({ ...prev, [report.id]: value }))
              }
              onCancelReply={() => setReplyOpenId(null)}
              onSaveNote={() => void handleSaveNote(report)}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default AuthenticityReports;
