import React from 'react';
import {
  CheckIcon,
  CloseIcon,
  EmailIcon,
  HistoryIcon,
  MessageIcon,
  SendIcon,
} from '@/components/icons';
import type { AuthenticityReport, EnrichedAuditEntry, ReportStatus } from './types';
import {
  REPORT_STATUS_META,
  formatAbsoluteDateTime,
  formatRelativeTime,
  resolveIssueLabel,
} from './reportHelpers';
import { ReportHistoryStrip } from './ReportHistoryStrip';

const DETAILS_LIMIT = 180;
const STATUS_OPTIONS: ReportStatus[] = ['OPEN', 'IN_REVIEW', 'RESOLVED', 'DISMISSED'];

interface ReportStreamCardProps {
  report: AuthenticityReport;
  isExpanded: boolean;
  isHistoryOpen: boolean;
  historyEntries: EnrichedAuditEntry[];
  loadingHistory: boolean;
  isStatusEditing: boolean;
  activeDraftStatus: ReportStatus;
  isReplyOpen: boolean;
  draftNote: string;
  isSaving: boolean;
  emailToast?: string;
  onToggleExpand: () => void;
  onToggleHistory: () => void;
  onOpenMail: (issueLabel: string) => void;
  onOpenStatusEdit: () => void;
  onSelectDraftStatus: (status: ReportStatus) => void;
  onCancelStatusEdit: () => void;
  onSaveStatus: () => void;
  onOpenReply: () => void;
  onChangeNote: (value: string) => void;
  onCancelReply: () => void;
  onSaveNote: () => void;
}

export const ReportStreamCard: React.FC<ReportStreamCardProps> = ({
  report,
  isExpanded,
  isHistoryOpen,
  historyEntries,
  loadingHistory,
  isStatusEditing,
  activeDraftStatus,
  isReplyOpen,
  draftNote,
  isSaving,
  emailToast,
  onToggleExpand,
  onToggleHistory,
  onOpenMail,
  onOpenStatusEdit,
  onSelectDraftStatus,
  onCancelStatusEdit,
  onSaveStatus,
  onOpenReply,
  onChangeNote,
  onCancelReply,
  onSaveNote,
}) => {
  const meta = REPORT_STATUS_META[report.status] || REPORT_STATUS_META.OPEN;
  const issueLabel = resolveIssueLabel(report);
  const isLong = report.details.length > DETAILS_LIMIT;
  const displayDetails =
    isExpanded || !isLong
      ? report.details
      : `${report.details.slice(0, DETAILS_LIMIT).trimEnd()}...`;
  const isUnseen = !report.is_seen;

  return (
    <article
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
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '3px', minWidth: 0 }}>
          <span style={{ fontFamily: 'monospace', fontWeight: 700, fontSize: '13px', color: '#ffffff' }}>
            {report.reference_code}
          </span>
          <span style={{ fontFamily: 'monospace', fontSize: '11px', color: '#a1a1aa' }}>
            {report.sku}
          </span>
          <span style={{ fontSize: '11px', color: '#71717a' }}>
            {formatRelativeTime(report.created_at)} · {formatAbsoluteDateTime(report.created_at)}
          </span>
        </div>

        <button
          type="button"
          onClick={onToggleHistory}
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
        <ReportHistoryStrip entries={historyEntries} loading={loadingHistory} />
      ) : (
        <>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', minWidth: 0 }}>
              <span style={{ fontSize: '14px', fontWeight: 700, color: '#ffffff' }}>
                {report.reporter_name}
              </span>
              <span style={{ fontSize: '12px', color: report.custom_issue_type ? '#6ee7b7' : '#a1a1aa' }}>
                {issueLabel}
              </span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '4px' }}>
              <button
                type="button"
                onClick={() => onOpenMail(issueLabel)}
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

              {emailToast && (
                <span style={{ fontSize: '10px', fontFamily: 'monospace', color: '#a1a1aa' }}>
                  {emailToast}
                </span>
              )}
            </div>
          </div>

          <div style={{ fontSize: '14px', color: '#f4f4f5', lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>
            {displayDetails}
            {isLong && (
              <button
                type="button"
                onClick={onToggleExpand}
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
              <span style={{ fontSize: '13px', color: '#d4d4d8', lineHeight: 1.55, whiteSpace: 'pre-wrap' }}>
                {report.admin_notes}
              </span>
            </div>
          )}

          <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: '8px', paddingTop: '2px' }}>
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
                  onChange={(e) => onChangeNote(e.target.value)}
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
                STATUS_OPTIONS.map((status) => {
                  const selected = activeDraftStatus === status;
                  const statusMeta = REPORT_STATUS_META[status] || REPORT_STATUS_META.OPEN;
                  return (
                    <button
                      key={status}
                      type="button"
                      onClick={() => onSelectDraftStatus(status)}
                      style={{
                        flexShrink: 0,
                        padding: '4px 9px',
                        borderRadius: '999px',
                        border: selected ? '1px solid #f4f4f5' : '1px solid #27272a',
                        backgroundColor: selected ? statusMeta.bg : '#09090b',
                        color: selected ? statusMeta.color : '#a1a1aa',
                        fontSize: '10px',
                        fontWeight: 700,
                        letterSpacing: '0.6px',
                        textTransform: 'uppercase',
                        cursor: 'pointer',
                      }}
                    >
                      {statusMeta.label}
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
                    onClick={onCancelReply}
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
                    disabled={isSaving}
                    onClick={onSaveNote}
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
                    onClick={onCancelStatusEdit}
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
                    disabled={isSaving}
                    onClick={onSaveStatus}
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
                    <span>{isSaving ? 'Saving' : 'Save'}</span>
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={onOpenStatusEdit}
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
                    onClick={onOpenReply}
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
};
