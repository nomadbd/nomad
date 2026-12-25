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

const ROLE_OPTIONS = ['PARTNER', 'STAFF', 'MANAGER', 'ADMIN'];

export const OfficialNoticesPanel: React.FC<Props> = ({
  isAdmin = true,
  onNoticePublished,
}) => {
  const [notices, setNotices] = useState<OfficialNotice[]>([]);
  const [letterheads, setLetterheads] = useState<NoticeLetterhead[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [selectedNotice, setSelectedNotice] = useState<OfficialNotice | null>(null);
  const [showComposer, setShowComposer] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [letterheadId, setLetterheadId] = useState('');
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('');
  const [bodyMarkdown, setBodyMarkdown] = useState('');
  const [priority, setPriority] = useState<NoticePriority>('NORMAL');
  const [audienceRoles, setAudienceRoles] = useState<string[]>(['PARTNER']);
  const [effectiveFrom, setEffectiveFrom] = useState(new Date().toISOString().slice(0, 10));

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
      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search memo no., subject, issuer..."
          style={{ flex: 1, minWidth: '200px', padding: '9px 12px', borderRadius: '8px' }}
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          style={{ padding: '9px 12px', borderRadius: '8px' }}
        >
          <option value="ALL">ALL STATUS</option>
          <option value="DRAFT">DRAFT</option>
          <option value="PUBLISHED">PUBLISHED</option>
          <option value="RECALLED">RECALLED</option>
        </select>
        {isAdmin && (
          <button
            type="button"
            onClick={() => setShowComposer((v) => !v)}
            style={{ padding: '9px 14px', borderRadius: '8px', fontWeight: 600, cursor: 'pointer' }}
          >
            {showComposer ? 'Close Composer' : '+ New Official Notice'}
          </button>
        )}
      </div>

      {showComposer && isAdmin && (
        <div
          style={{
            border: '1px solid rgba(255,255,255,0.16)',
            borderRadius: '12px',
            padding: '16px',
            display: 'flex',
            flexDirection: 'column',
            gap: '10px',
          }}
        >
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '10px' }}>
            <select
              value={letterheadId}
              onChange={(e) => setLetterheadId(e.target.value)}
              style={{ padding: '8px 10px', borderRadius: '8px' }}
            >
              {letterheads.map((lh) => (
                <option key={lh.id} value={lh.id}>
                  {lh.org_name} ({lh.memo_prefix})
                </option>
              ))}
            </select>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as NoticePriority)}
              style={{ padding: '8px 10px', borderRadius: '8px' }}
            >
              <option value="LOW">LOW</option>
              <option value="NORMAL">NORMAL</option>
              <option value="HIGH">HIGH</option>
              <option value="URGENT">URGENT</option>
            </select>
            <input
              type="date"
              value={effectiveFrom}
              onChange={(e) => setEffectiveFrom(e.target.value)}
              style={{ padding: '8px 10px', borderRadius: '8px' }}
            />
          </div>

          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Notice heading / title"
            style={{ padding: '9px 12px', borderRadius: '8px' }}
          />
          <input
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Official subject line"
            style={{ padding: '9px 12px', borderRadius: '8px' }}
          />
          <textarea
            rows={5}
            value={bodyMarkdown}
            onChange={(e) => setBodyMarkdown(e.target.value)}
            placeholder="Write the official notice body..."
            style={{ padding: '10px 12px', borderRadius: '8px' }}
          />

          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
            {ROLE_OPTIONS.map((role) => (
              <label key={role} style={{ display: 'flex', gap: '4px', alignItems: 'center', fontSize: '12px' }}>
                <input
                  type="checkbox"
                  checked={audienceRoles.includes(role)}
                  onChange={() => toggleRole(role)}
                />
                {role}
              </label>
            ))}
          </div>

          <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
            <button
              type="button"
              disabled={submitting}
              onClick={() => handleCreateAndPublish(false)}
              style={{ padding: '9px 14px', borderRadius: '8px', cursor: 'pointer' }}
            >
              Save Draft
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={() => handleCreateAndPublish(true)}
              style={{ padding: '9px 14px', borderRadius: '8px', fontWeight: 600, cursor: 'pointer' }}
            >
              {submitting ? 'Publishing...' : 'Publish & Notify'}
            </button>
          </div>
        </div>
      )}

      {loading ? (
        <div style={{ fontSize: '12px', opacity: 0.7 }}>Loading notices...</div>
      ) : notices.length === 0 ? (
        <div style={{ fontSize: '12px', opacity: 0.7 }}>No official notices found.</div>
      ) : (
        notices.map((n) => (
          <div
            key={n.id}
            style={{
              border: '1px solid rgba(255,255,255,0.12)',
              borderRadius: '10px',
              padding: '12px 14px',
              display: 'flex',
              justifyContent: 'space-between',
              gap: '12px',
              flexWrap: 'wrap',
              alignItems: 'center',
            }}
          >
            <div style={{ minWidth: 0, flex: 1 }}>
              <div style={{ fontSize: '11px', opacity: 0.75 }}>
                {n.memo_no} • {n.status} • {n.priority} • {n.audience_roles.join(', ')}
              </div>
              <div style={{ fontSize: '14px', fontWeight: 700, marginTop: '2px' }}>{n.title}</div>
              <div style={{ fontSize: '12px', opacity: 0.85 }}>{n.subject}</div>
            </div>

            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                type="button"
                onClick={() => setSelectedNotice(n)}
                style={{ padding: '6px 12px', borderRadius: '8px', cursor: 'pointer' }}
              >
                View / PDF
              </button>
              {isAdmin && n.status === 'DRAFT' && (
                <button
                  type="button"
                  onClick={() => handlePublishExisting(n.id)}
                  style={{ padding: '6px 12px', borderRadius: '8px', cursor: 'pointer' }}
                >
                  Publish
                </button>
              )}
              {isAdmin && n.status === 'PUBLISHED' && (
                <button
                  type="button"
                  onClick={() => handleRecallExisting(n.id)}
                  style={{ padding: '6px 12px', borderRadius: '8px', cursor: 'pointer' }}
                >
                  Recall
                </button>
              )}
            </div>
          </div>
        ))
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
