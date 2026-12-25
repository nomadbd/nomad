import React, { useCallback, useEffect, useState } from 'react';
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
  onNoticePublished?: (notice: OfficialNotice) => Promise<void> | void;
}

const STATUS_PILLS = ['ALL', 'DRAFT', 'PUBLISHED', 'RECALLED'] as const;
const PRIORITY_PILLS: NoticePriority[] = ['LOW', 'NORMAL', 'HIGH', 'URGENT'];
const ROLE_PILLS = ['PARTNER', 'STAFF', 'MANAGER', 'ADMIN'] as const;

const mutedText = '#9A9AA2';
const softText = '#C4C4CC';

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

const fieldStyle: React.CSSProperties = {
  width: '100%',
  background: '#0A0A0D',
  border: '1px solid #222228',
  borderRadius: '8px',
  padding: '10px 12px',
  color: '#FFFFFF',
  fontSize: '12.5px',
  fontFamily: 'inherit',
  outline: 'none',
  boxSizing: 'border-box',
};

export const OfficialNoticesPanel: React.FC<Props> = ({
  isAdmin = true,
  onNoticePublished,
}) => {
  const [notices, setNotices] = useState<OfficialNotice[]>([]);
  const [letterheads, setLetterheads] = useState<NoticeLetterhead[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [selectedNotice, setSelectedNotice] = useState<OfficialNotice | null>(null);
  const [showComposer, setShowComposer] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [letterheadId, setLetterheadId] = useState('');
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('');
  const [bodyMarkdown, setBodyMarkdown] = useState('');
  const [priority, setPriority] = useState<NoticePriority>('NORMAL');
  const [audienceRoles, setAudienceRoles] = useState<string[]>(['PARTNER']);
  const [effectiveFrom, setEffectiveFrom] = useState(
    new Date().toISOString().slice(0, 10)
  );

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [lhs, list] = await Promise.all([
        fetchLetterheads(),
        fetchOfficialNotices({ query: search, status: statusFilter }),
      ]);
      setLetterheads(lhs);
      if (lhs.length > 0 && !letterheadId) setLetterheadId(lhs[0].id);
      setNotices(list);
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, letterheadId]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const toggleRole = (role: string) => {
    setAudienceRoles((prev) =>
      prev.includes(role) ? prev.filter((r) => r !== role) : [...prev, role]
    );
  };

  const handleCreateAndPublish = async (publishNow: boolean) => {
    if (!title.trim() || !subject.trim() || !bodyMarkdown.trim()) return;
    setSubmitting(true);
    try {
      const draft = await createDraftNotice({
        letterhead_id: letterheadId || null,
        title,
        subject,
        body_markdown: bodyMarkdown,
        priority,
        audience_roles: audienceRoles.length > 0 ? audienceRoles : ['PARTNER'],
        effective_from: effectiveFrom,
      });

      let finalNotice = draft;
      if (publishNow) {
        finalNotice = await publishNotice(draft.id);
        if (onNoticePublished) await onNoticePublished(finalNotice);
      }

      setTitle('');
      setSubject('');
      setBodyMarkdown('');
      setShowComposer(false);
      await loadAll();
      setSelectedNotice(finalNotice);
    } finally {
      setSubmitting(false);
    }
  };

  const handlePublishExisting = async (id: string) => {
    setSubmitting(true);
    try {
      const published = await publishNotice(id);
      if (onNoticePublished) await onNoticePublished(published);
      await loadAll();
    } finally {
      setSubmitting(false);
    }
  };

  const handleRecallExisting = async (id: string) => {
    await recallNotice(id);
    await loadAll();
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
      <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search memo, subject, issuer..."
          style={{ ...fieldStyle, flex: 1, padding: '9px 12px', fontSize: '12px' }}
        />
        {isAdmin && (
          <button
            type="button"
            onClick={() => setShowComposer((v) => !v)}
            style={{
              padding: '9px 12px',
              borderRadius: '8px',
              border: '1px solid #3A3A44',
              background: showComposer ? '#FFFFFF' : '#111116',
              color: showComposer ? '#000000' : '#FFFFFF',
              fontSize: '9.5px',
              fontWeight: '700',
              letterSpacing: '1.2px',
              cursor: 'pointer',
              whiteSpace: 'nowrap',
              flexShrink: 0,
            }}
          >
            {showComposer ? 'CLOSE' : '+ NEW'}
          </button>
        )}
      </div>

      <div
        className="sheet-scroll"
        style={{
          display: 'flex',
          gap: '6px',
          overflowX: 'auto',
          paddingBottom: '2px',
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

      {showComposer && isAdmin && (
        <div
          style={{
            background: '#0A0A0D',
            border: '1px solid #222228',
            borderRadius: '10px',
            padding: '14px',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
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
                  onClick={() => setPriority(p)}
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
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '10px',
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
                ...fieldStyle,
                width: 'auto',
                padding: '6px 10px',
                fontSize: '11px',
                colorScheme: 'dark',
              }}
            />
          </div>

          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Heading / title..."
            style={fieldStyle}
          />
          <input
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Official subject..."
            style={fieldStyle}
          />
          <textarea
            rows={4}
            value={bodyMarkdown}
            onChange={(e) => setBodyMarkdown(e.target.value)}
            placeholder="Notice body..."
            style={{ ...fieldStyle, resize: 'none' }}
          />

          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              type="button"
              disabled={submitting}
              onClick={() => handleCreateAndPublish(false)}
              style={{
                flex: 1,
                padding: '10px',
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
                padding: '10px',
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
      )}

      {loading ? (
        <div style={{ fontSize: '11px', color: mutedText, padding: '8px 0' }}>
          Loading notices...
        </div>
      ) : notices.length === 0 ? (
        <div style={{ fontSize: '11px', color: mutedText, padding: '8px 0' }}>
          No official notices found.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {notices.map((n) => (
            <div
              key={n.id}
              style={{
                background: '#0A0A0D',
                border: '1px solid #222228',
                borderRadius: '8px',
                padding: '11px 13px',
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
