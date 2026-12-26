import React, { useCallback, useEffect, useState } from 'react';
import { CloseIcon, PlusIcon } from '@/components/icons';
import { NoticeLetterhead, NoticePriority, OfficialNotice } from './types';
import {
  acknowledgeNotice,
  createDraftNotice,
  fetchLetterheads,
  fetchOfficialNotices,
  publishNotice,
  recallNotice,
} from './noticeService';
import { OfficialNoticeModal } from './OfficialNoticeModal';

interface Props {
  isAdmin?: boolean;
  searchQuery?: string;
  onComposerOpenChange?: (open: boolean) => void;
  onNoticePublished?: (notice: OfficialNotice) => Promise<void> | void;
}

const STATUS_PILLS = ['ALL', 'DRAFT', 'PUBLISHED', 'RECALLED'] as const;
const PRIORITY_PILLS: NoticePriority[] = ['LOW', 'NORMAL', 'HIGH', 'URGENT'];
const ROLE_PILLS = ['PARTNER', 'STAFF', 'MANAGER', 'ADMIN'] as const;

const mutedText = '#9A9AA2';
const softText = '#C4C4CC';
const alertColor = '#EF4444';
const alertSoft = '#FCA5A5';

const pillStyle = (active: boolean): React.CSSProperties => ({
  padding: '5px 11px',
  fontSize: '9.5px',
  fontWeight: '700',
  letterSpacing: '1px',
  borderRadius: '999px',
  background: active ? '#16161C' : 'transparent',
  color: active ? '#FFFFFF' : softText,
  border: `1px solid ${active ? '#FFFFFF' : '#26262F'}`,
  cursor: 'pointer',
  whiteSpace: 'nowrap',
  flexShrink: 0,
  transition: 'all 0.2s ease',
});

const underlineStyle: React.CSSProperties = {
  width: '100%',
  background: 'transparent',
  border: 'none',
  borderBottom: '1px solid #2A2A30',
  borderRadius: 0,
  padding: '10px 0',
  color: '#FFFFFF',
  fontSize: '12.5px',
  fontFamily: 'inherit',
  outline: 'none',
  boxSizing: 'border-box',
};

export const OfficialNoticesPanel: React.FC<Props> = ({
  isAdmin = true,
  searchQuery = '',
  onComposerOpenChange,
  onNoticePublished,
}) => {
  const [notices, setNotices] = useState<OfficialNotice[]>([]);
  const [letterheads, setLetterheads] = useState<NoticeLetterhead[]>([]);
  const [loading, setLoading] = useState(true);
  const [debouncedQuery, setDebouncedQuery] = useState(searchQuery);
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [selectedNotice, setSelectedNotice] = useState<OfficialNotice | null>(null);
  const [showComposer, setShowComposer] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [actionError, setActionError] = useState('');

  const [letterheadId, setLetterheadId] = useState('');
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('');
  const [bodyMarkdown, setBodyMarkdown] = useState('');
  const [priority, setPriority] = useState<NoticePriority | null>(null);
  const [audienceRoles, setAudienceRoles] = useState<string[]>([]);
  const [effectiveFrom, setEffectiveFrom] = useState(
    new Date().toISOString().slice(0, 10)
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchQuery);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  useEffect(() => {
    onComposerOpenChange?.(showComposer);
    return () => {
      onComposerOpenChange?.(false);
    };
  }, [showComposer, onComposerOpenChange]);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [lhs, list] = await Promise.all([
        fetchLetterheads(),
        fetchOfficialNotices({ query: debouncedQuery, status: statusFilter }),
      ]);
      setLetterheads(lhs);
      if (lhs.length > 0 && !letterheadId) setLetterheadId(lhs[0].id);
      setNotices(list);
    } finally {
      setLoading(false);
    }
  }, [debouncedQuery, statusFilter, letterheadId]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const toggleRole = (role: string) => {
    setFormError('');
    setAudienceRoles((prev) =>
      prev.includes(role) ? prev.filter((r) => r !== role) : [...prev, role]
    );
  };

  const handleCreateAndPublish = async (publishNow: boolean) => {
    if (!priority) {
      setFormError('Select a priority before proceeding.');
      return;
    }
    if (audienceRoles.length === 0) {
      setFormError('Select at least one audience role.');
      return;
    }
    if (!title.trim() || !subject.trim() || !bodyMarkdown.trim()) {
      setFormError('Heading, subject, and body are required.');
      return;
    }

    setFormError('');
    setActionError('');
    setSubmitting(true);
    try {
      const draft = await createDraftNotice({
        letterhead_id: letterheadId || null,
        title,
        subject,
        body_markdown: bodyMarkdown,
        priority,
        audience_roles: audienceRoles,
        effective_from: effectiveFrom,
      });

      let finalNotice = draft;
      if (publishNow) {
        finalNotice = await publishNotice(draft.id);
        if (onNoticePublished) {
          try {
            await onNoticePublished(finalNotice);
          } catch (notifyErr: any) {
            setActionError(
              notifyErr?.message ||
                'Notice published, but notification dispatch failed.'
            );
          }
        }
      }

      setTitle('');
      setSubject('');
      setBodyMarkdown('');
      setPriority(null);
      setAudienceRoles([]);
      setShowComposer(false);
      await loadAll();
      setSelectedNotice(finalNotice);
    } catch (err: any) {
      setFormError(err?.message || 'Failed to save or publish notice.');
    } finally {
      setSubmitting(false);
    }
  };

  const handlePublishExisting = async (id: string) => {
    setActionError('');
    setSubmitting(true);
    try {
      const published = await publishNotice(id);
      if (onNoticePublished) {
        try {
          await onNoticePublished(published);
        } catch (notifyErr: any) {
          setActionError(
            notifyErr?.message ||
              'Notice published, but notification dispatch failed.'
          );
        }
      }
      await loadAll();
    } catch (err: any) {
      setActionError(err?.message || 'Failed to publish notice.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRecallExisting = async (id: string) => {
    setActionError('');
    try {
      await recallNotice(id);
      await loadAll();
    } catch (err: any) {
      setActionError(err?.message || 'Failed to recall notice.');
    }
  };

  if (showComposer && isAdmin) {
    return (
      <div
        style={{
          position: 'fixed',
          inset: 0,
          backgroundColor: '#050507',
          zIndex: 150,
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        <div
          style={{
            padding: '16px 20px',
            borderBottom: '1px solid #222228',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexShrink: 0,
          }}
        >
          <span
            style={{
              fontSize: '10.5px',
              fontWeight: '700',
              letterSpacing: '1.5px',
              color: '#FFFFFF',
            }}
          >
            NEW OFFICIAL NOTICE
          </span>
          <button
            type="button"
            onClick={() => {
              setFormError('');
              setShowComposer(false);
            }}
            style={{
              background: 'transparent',
              border: 'none',
              color: '#FFF',
              padding: '4px',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
            }}
          >
            <CloseIcon style={{ width: 14, height: 14 }} />
          </button>
        </div>

        <div
          className="sheet-scroll"
          style={{
            flex: 1,
            overflowY: 'auto',
            padding: '18px 20px 32px 20px',
            display: 'flex',
            flexDirection: 'column',
            gap: '16px',
            maxWidth: '540px',
            width: '100%',
            margin: '0 auto',
            boxSizing: 'border-box',
          }}
        >
          {letterheads.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <span
                style={{
                  fontSize: '9px',
                  fontWeight: '700',
                  letterSpacing: '1.5px',
                  color: softText,
                }}
              >
                LETTERHEAD
              </span>
              <div
                className="sheet-scroll"
                style={{ display: 'flex', gap: '6px', overflowX: 'auto' }}
              >
                {letterheads.map((lh) => (
                  <button
                    key={lh.id}
                    type="button"
                    onClick={() => setLetterheadId(lh.id)}
                    style={pillStyle(letterheadId === lh.id)}
                  >
                    {lh.org_name}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <span
              style={{
                fontSize: '9px',
                fontWeight: '700',
                letterSpacing: '1.5px',
                color: softText,
              }}
            >
              PRIORITY
            </span>
            <div
              className="sheet-scroll"
              style={{ display: 'flex', gap: '6px', overflowX: 'auto' }}
            >
              {PRIORITY_PILLS.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => {
                    setFormError('');
                    setPriority(p);
                  }}
                  style={pillStyle(priority === p)}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <span
              style={{
                fontSize: '9px',
                fontWeight: '700',
                letterSpacing: '1.5px',
                color: softText,
              }}
            >
              AUDIENCE
            </span>
            <div
              className="sheet-scroll"
              style={{ display: 'flex', gap: '6px', overflowX: 'auto' }}
            >
              {ROLE_PILLS.map((role) => (
                <button
                  key={role}
                  type="button"
                  onClick={() => toggleRole(role)}
                  style={pillStyle(audienceRoles.includes(role))}
                >
                  {role}
                </button>
              ))}
            </div>
            {audienceRoles.length > 0 && (
              <div
                style={{
                  fontSize: '10px',
                  lineHeight: 1.45,
                  color: alertSoft,
                  borderLeft: `2px solid ${alertColor}`,
                  paddingLeft: '8px',
                  marginTop: '2px',
                }}
              >
                Warning: Notice will be visible to {audienceRoles.join(', ')}. Verify audience before publishing.
              </div>
            )}
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '10px',
              borderBottom: '1px solid #2A2A30',
              paddingBottom: '8px',
            }}
          >
            <span
              style={{
                fontSize: '9px',
                fontWeight: '700',
                letterSpacing: '1.5px',
                color: softText,
              }}
            >
              EFFECTIVE DATE
            </span>
            <input
              type="date"
              value={effectiveFrom}
              onChange={(e) => setEffectiveFrom(e.target.value)}
              style={{
                background: 'transparent',
                border: 'none',
                color: '#FFFFFF',
                fontSize: '11.5px',
                fontFamily: 'inherit',
                outline: 'none',
                colorScheme: 'dark',
              }}
            />
          </div>

          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Heading / title..."
            style={underlineStyle}
          />
          <input
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Official subject..."
            style={underlineStyle}
          />
          <textarea
            rows={6}
            value={bodyMarkdown}
            onChange={(e) => setBodyMarkdown(e.target.value)}
            placeholder="Notice body..."
            style={{ ...underlineStyle, resize: 'none' }}
          />

          {formError && (
            <div
              style={{
                fontSize: '10.5px',
                color: alertSoft,
                borderLeft: `2px solid ${alertColor}`,
                paddingLeft: '8px',
                letterSpacing: '0.4px',
              }}
            >
              {formError}
            </div>
          )}
        </div>

        <div
          style={{
            padding: '14px 20px',
            borderTop: '1px solid #222228',
            display: 'flex',
            gap: '8px',
            maxWidth: '540px',
            width: '100%',
            margin: '0 auto',
            boxSizing: 'border-box',
            flexShrink: 0,
          }}
        >
          <button
            type="button"
            disabled={submitting}
            onClick={() => handleCreateAndPublish(false)}
            style={{
              flex: 1,
              padding: '12px',
              borderRadius: '6px',
              border: '1px solid #2D2D36',
              background: 'transparent',
              color: softText,
              fontSize: '9.5px',
              fontWeight: '700',
              letterSpacing: '1.5px',
              cursor: 'pointer',
            }}
          >
            DRAFT
          </button>
          <button
            type="button"
            disabled={submitting}
            onClick={() => handleCreateAndPublish(true)}
            style={{
              flex: 1.4,
              padding: '12px',
              borderRadius: '6px',
              border: '1px solid #FFFFFF',
              background: '#FFFFFF',
              color: '#000000',
              fontSize: '9.5px',
              fontWeight: '700',
              letterSpacing: '1.5px',
              cursor: 'pointer',
            }}
          >
            {submitting ? 'PUBLISHING...' : 'PUBLISH & NOTIFY'}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', width: '100%' }}>
      {actionError && (
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '8px',
            borderLeft: `2px solid ${alertColor}`,
            paddingLeft: '10px',
            paddingTop: '4px',
            paddingBottom: '4px',
            fontSize: '11px',
            color: alertSoft,
            lineHeight: 1.4,
          }}
        >
          <span>{actionError}</span>
          <button
            type="button"
            onClick={() => setActionError('')}
            aria-label="Dismiss error"
            style={{
              background: 'transparent',
              border: 'none',
              color: alertSoft,
              padding: '2px',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              flexShrink: 0,
            }}
          >
            <CloseIcon style={{ width: 11, height: 11 }} />
          </button>
        </div>
      )}

      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '12px',
        }}
      >
        <div
          className="sheet-scroll"
          style={{
            display: 'flex',
            gap: '6px',
            overflowX: 'auto',
            paddingBottom: '2px',
            flex: 1,
            minWidth: 0,
          }}
        >
          {STATUS_PILLS.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              style={pillStyle(statusFilter === st)}
            >
              {st}
            </button>
          ))}
        </div>

        {isAdmin && (
          <button
            type="button"
            onClick={() => {
              setFormError('');
              setActionError('');
              setShowComposer(true);
            }}
            style={{
              background: 'transparent',
              border: 'none',
              padding: '2px 0',
              color: softText,
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              fontSize: '10px',
              fontWeight: '600',
              letterSpacing: '1px',
              cursor: 'pointer',
              whiteSpace: 'nowrap',
              flexShrink: 0,
              transition: 'color 0.2s',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.color = '#FFF')}
            onMouseLeave={(e) => (e.currentTarget.style.color = softText)}
          >
            <PlusIcon style={{ width: 12, height: 12 }} />
            <span>NEW</span>
          </button>
        )}
      </div>

      {loading ? (
        <div style={{ fontSize: '11px', color: mutedText, padding: '8px 0' }}>
          Loading notices...
        </div>
      ) : notices.length === 0 ? (
        <div style={{ fontSize: '11px', color: mutedText, padding: '8px 0' }}>
          No official notices found.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          {notices.map((n) => (
            <div
              key={n.id}
              style={{
                borderBottom: '1px solid #18181E',
                padding: '12px 0',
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
                  gap: '8px',
                }}
              >
                <span
                  style={{
                    fontSize: '9.5px',
                    color: mutedText,
                    letterSpacing: '0.8px',
                  }}
                >
                  {n.memo_no} · {n.audience_roles.join(', ')}
                </span>
                <span
                  style={{
                    fontSize: '9px',
                    fontWeight: '700',
                    letterSpacing: '1px',
                    color: n.status === 'PUBLISHED' ? '#FFFFFF' : softText,
                  }}
                >
                  {n.status}
                </span>
              </div>

              <div>
                <div style={{ fontSize: '12.5px', fontWeight: '600', color: '#FFF' }}>
                  {n.title}
                </div>
                <div style={{ fontSize: '11px', color: softText, marginTop: '2px' }}>
                  {n.subject}
                </div>
              </div>

              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={() => setSelectedNotice(n)}
                  style={pillStyle(false)}
                >
                  VIEW / PDF
                </button>
                {isAdmin && n.status === 'DRAFT' && (
                  <button
                    type="button"
                    onClick={() => handlePublishExisting(n.id)}
                    style={pillStyle(true)}
                  >
                    PUBLISH
                  </button>
                )}
                {isAdmin && n.status === 'PUBLISHED' && (
                  <button
                    type="button"
                    onClick={() => handleRecallExisting(n.id)}
                    style={pillStyle(false)}
                  >
                    RECALL
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <OfficialNoticeModal
        notice={selectedNotice}
        onClose={() => setSelectedNotice(null)}
        canAcknowledge={!isAdmin}
        onAcknowledge={async (id) => {
          await acknowledgeNotice(id);
          await loadAll();
          setSelectedNotice(null);
        }}
      />
    </div>
  );
};
