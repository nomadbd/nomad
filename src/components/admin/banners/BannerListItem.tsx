import React, { useState } from 'react';
import { supabase } from '../../../supabaseClient';
import { EditIcon, PinIcon, HistoryIcon, CloseIcon } from '../../icons';

export interface BannerEditEntry {
  edited_at: string;
  title: string;
  body?: string | null;
  link_url?: string | null;
  cta_text?: string | null;
}

export interface BannerRecord {
  id: string;
  type?: 'image' | 'article';
  media_type?: 'text' | 'image' | 'video' | null;
  title: string;
  subtitle?: string | null;
  article_body?: string | null;
  image_url?: string | null;
  video_url?: string | null;
  public_id?: string | null;
  link_url?: string | null;
  cta_text?: string | null;
  slot_key?: string | null;
  sort_order?: number | null;
  is_active?: boolean;
  start_date?: string | null;
  end_date?: string | null;
  created_at?: string | null;
  styles?: Record<string, any> | null;
  edit_history?: BannerEditEntry[] | string | null;
}

const toInputDatetime = (iso?: string | null): string => {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const offset = d.getTimezoneOffset();
  const local = new Date(d.getTime() - offset * 60000);
  return local.toISOString().slice(0, 16);
};

const formatDateTime = (iso?: string | null): string => {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString([], {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const parseEditHistory = (raw: unknown): BannerEditEntry[] => {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw as BannerEditEntry[];
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
};

interface BannerListItemProps {
  item: BannerRecord;
  onChanged: () => void;
  onEdit: (item: BannerRecord) => void;
  onDeleted?: (item: BannerRecord) => Promise<void> | void;
}

export const BannerListItem: React.FC<BannerListItemProps> = ({
  item,
  onChanged,
  onEdit,
  onDeleted,
}) => {
  const [editingSchedule, setEditingSchedule] = useState<boolean>(false);
  const [showHistory, setShowHistory] = useState<boolean>(false);
  const [startVal, setStartVal] = useState<string>(toInputDatetime(item.start_date));
  const [endVal, setEndVal] = useState<string>(toInputDatetime(item.end_date));
  const [saving, setSaving] = useState<boolean>(false);
  const [deleting, setDeleting] = useState<boolean>(false);

  const isActive = item.is_active ?? true;
  const isPinned = Number(item.sort_order) === 1;
  const bodyText = item.article_body || item.subtitle || '';
  const historyList = parseEditHistory(item.edit_history);

  const handleTogglePin = async () => {
    await supabase
      .from('banners')
      .update({ sort_order: isPinned ? null : 1 })
      .eq('id', item.id);
    onChanged();
  };

  const handleToggleActive = async () => {
    await supabase
      .from('banners')
      .update({ is_active: !isActive })
      .eq('id', item.id);
    onChanged();
  };

  const handleSaveSchedule = async () => {
    setSaving(true);
    await supabase
      .from('banners')
      .update({
        start_date: startVal ? new Date(startVal).toISOString() : null,
        end_date: endVal ? new Date(endVal).toISOString() : null,
      })
      .eq('id', item.id);
    setSaving(false);
    setEditingSchedule(false);
    onChanged();
  };

  const handleDelete = async () => {
    if (deleting) return;
    setDeleting(true);
    try {
      if (onDeleted) {
        await onDeleted(item);
      }
      await supabase.from('banners').delete().eq('id', item.id);
      onChanged();
    } finally {
      setDeleting(false);
    }
  };

  return (
    <article
      style={{
        backgroundColor: '#0b0b0e',
        border: isPinned ? '1px solid #52525b' : '1px solid #1b1b20',
        borderRadius: '16px',
        padding: '16px',
        display: 'grid',
        gap: '12px',
        boxSizing: 'border-box',
      }}
    >
      {/* Top Action Bar: Timestamp left, EditIcon -> PinIcon -> HistoryIcon right */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '8px',
        }}
      >
        <span style={{ fontSize: '11.5px', color: '#71717a' }}>
          {formatDateTime(item.created_at)}
        </span>

        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <button
            type="button"
            onClick={() => onEdit(item)}
            aria-label="Edit banner"
            title="Edit"
            style={{
              background: 'none',
              border: 'none',
              padding: '4px',
              margin: 0,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#d4d4d8',
            }}
          >
            <EditIcon size={15} color="currentColor" />
          </button>

          <button
            type="button"
            onClick={handleTogglePin}
            aria-label={isPinned ? 'Unpin banner' : 'Pin banner'}
            title={isPinned ? 'Unpin' : 'Pin'}
            style={{
              background: 'none',
              border: 'none',
              padding: '4px',
              margin: 0,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: isPinned ? '#fafafa' : '#a1a1aa',
            }}
          >
            <PinIcon size={15} color="currentColor" />
          </button>

          <button
            type="button"
            onClick={() => setShowHistory((v) => !v)}
            aria-label="Toggle edit history"
            title={`History (${historyList.length})`}
            style={{
              background: 'none',
              border: 'none',
              padding: '4px',
              margin: 0,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: showHistory ? '#fafafa' : '#a1a1aa',
            }}
          >
            <HistoryIcon size={15} stroke="currentColor" />
          </button>
        </div>
      </div>

      {/* Main Content Area: Replaces with Edit History when open */}
      {showHistory ? (
        <div
          style={{
            padding: '12px',
            borderRadius: '12px',
            backgroundColor: '#101015',
            border: '1px solid #222229',
            display: 'grid',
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
            <span style={{ fontSize: '12px', fontWeight: 600, color: '#e4e4e7' }}>
              Edit History ({historyList.length})
            </span>
            <button
              type="button"
              onClick={() => setShowHistory(false)}
              aria-label="Close history"
              title="Close"
              style={{
                background: 'none',
                border: 'none',
                padding: '2px',
                margin: 0,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#a1a1aa',
              }}
            >
              <CloseIcon size={15} color="currentColor" />
            </button>
          </div>

          {historyList.length === 0 ? (
            <div style={{ fontSize: '12px', color: '#71717a' }}>No edits recorded yet.</div>
          ) : (
            historyList
              .slice()
              .reverse()
              .map((entry, idx) => (
                <div
                  key={`${entry.edited_at}-${idx}`}
                  style={{
                    padding: '9px 10px',
                    borderRadius: '9px',
                    backgroundColor: '#09090c',
                    border: '1px solid #1b1b22',
                    fontSize: '11.5px',
                    color: '#a1a1aa',
                    display: 'grid',
                    gap: '3px',
                  }}
                >
                  <div style={{ color: '#e4e4e7', fontWeight: 500 }}>
                    {formatDateTime(entry.edited_at)}
                  </div>
                  <div>Title: {entry.title || '—'}</div>
                  {entry.body && (
                    <div style={{ whiteSpace: 'pre-line' }}>Text: {entry.body}</div>
                  )}
                  {(entry.cta_text || entry.link_url) && (
                    <div>{[entry.cta_text, entry.link_url].filter(Boolean).join(' • ')}</div>
                  )}
                </div>
              ))
          )}
        </div>
      ) : (
        <>
          <div style={{ display: 'grid', gap: '6px' }}>
            <div
              style={{
                fontSize: '16px',
                fontWeight: 600,
                color: '#fafafa',
                lineHeight: 1.35,
                letterSpacing: '-0.01em',
              }}
            >
              {item.title}
            </div>
            {bodyText && (
              <p
                style={{
                  margin: 0,
                  fontSize: '13px',
                  color: '#a1a1aa',
                  lineHeight: 1.55,
                  whiteSpace: 'pre-line',
                }}
              >
                {bodyText}
              </p>
            )}
          </div>

          {item.video_url && (
            <video
              src={item.video_url}
              controls
              playsInline
              preload="metadata"
              style={{
                width: '100%',
                height: 'auto',
                borderRadius: '12px',
                border: '1px solid #222229',
                backgroundColor: '#000',
                display: 'block',
              }}
            />
          )}

          {!item.video_url && item.image_url && (
            <img
              src={item.image_url}
              alt={item.title}
              style={{
                width: '100%',
                height: 'auto',
                borderRadius: '12px',
                border: '1px solid #222229',
                display: 'block',
              }}
            />
          )}

          {(item.link_url || item.cta_text || item.start_date || item.end_date) && (
            <div
              style={{
                padding: '10px 12px',
                borderRadius: '10px',
                backgroundColor: '#101014',
                border: '1px solid #1b1b21',
                display: 'grid',
                gap: '4px',
                fontSize: '11.5px',
                color: '#8e8e99',
              }}
            >
              {(item.start_date || item.end_date) && (
                <div>
                  Schedule: {formatDateTime(item.start_date)} → {formatDateTime(item.end_date)}
                </div>
              )}
              {item.cta_text && (
                <div>
                  Button: <span style={{ color: '#d4d4d8' }}>{item.cta_text}</span>
                </div>
              )}
              {item.link_url && (
                <div style={{ wordBreak: 'break-all' }}>
                  Link: <span style={{ color: '#a1a1aa' }}>{item.link_url}</span>
                </div>
              )}
            </div>
          )}
        </>
      )}

      {editingSchedule && (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)',
            gap: '10px',
            padding: '12px',
            borderRadius: '12px',
            backgroundColor: '#111116',
            border: '1px solid #24242c',
          }}
        >
          <div>
            <div style={{ fontSize: '11px', color: '#8e8e99', marginBottom: '4px' }}>Start</div>
            <input
              type="datetime-local"
              value={startVal}
              onChange={(e) => setStartVal(e.target.value)}
              style={{
                width: '100%',
                padding: '7px 9px',
                borderRadius: '8px',
                border: '1px solid #27272f',
                backgroundColor: '#09090c',
                color: '#f4f4f5',
                fontSize: '11.5px',
                boxSizing: 'border-box',
              }}
            />
          </div>
          <div>
            <div style={{ fontSize: '11px', color: '#8e8e99', marginBottom: '4px' }}>End</div>
            <input
              type="datetime-local"
              value={endVal}
              onChange={(e) => setEndVal(e.target.value)}
              style={{
                width: '100%',
                padding: '7px 9px',
                borderRadius: '8px',
                border: '1px solid #27272f',
                backgroundColor: '#09090c',
                color: '#f4f4f5',
                fontSize: '11.5px',
                boxSizing: 'border-box',
              }}
            />
          </div>
          <div
            style={{
              gridColumn: '1 / -1',
              display: 'flex',
              justifyContent: 'flex-end',
              gap: '8px',
            }}
          >
            <button
              type="button"
              onClick={() => setEditingSchedule(false)}
              style={{
                padding: '6px 12px',
                borderRadius: '8px',
                border: '1px solid #27272f',
                backgroundColor: 'transparent',
                color: '#a1a1aa',
                fontSize: '11.5px',
                cursor: 'pointer',
              }}
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={handleSaveSchedule}
              style={{
                padding: '6px 13px',
                borderRadius: '8px',
                border: 'none',
                backgroundColor: '#fafafa',
                color: '#09090b',
                fontWeight: 600,
                fontSize: '11.5px',
                cursor: 'pointer',
              }}
            >
              {saving ? 'Saving...' : 'Save Time'}
            </button>
          </div>
        </div>
      )}

      {/* Bottom Controls: Schedule, Active/Paused single toggle button, Delete */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '8px',
          flexWrap: 'wrap',
          paddingTop: '12px',
          borderTop: '1px solid #17171c',
        }}
      >
        <div style={{ display: 'flex', gap: '7px', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => setEditingSchedule((v) => !v)}
            style={{
              padding: '6px 12px',
              borderRadius: '8px',
              border: '1px solid #25252e',
              backgroundColor: editingSchedule ? '#1b1b22' : '#121217',
              color: '#d4d4d8',
              fontSize: '11.5px',
              cursor: 'pointer',
            }}
          >
            Schedule
          </button>

          <button
            type="button"
            onClick={handleToggleActive}
            style={{
              padding: '6px 12px',
              borderRadius: '8px',
              border: isActive
                ? '1px solid rgba(34, 197, 94, 0.35)'
                : '1px solid #27272f',
              backgroundColor: isActive
                ? 'rgba(34, 197, 94, 0.12)'
                : '#121217',
              color: isActive ? '#4ade80' : '#a1a1aa',
              fontSize: '11.5px',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            {isActive ? '● Active' : '○ Paused'}
          </button>
        </div>

        <button
          type="button"
          disabled={deleting}
          onClick={handleDelete}
          style={{
            padding: '6px 12px',
            borderRadius: '8px',
            border: '1px solid #3f1d1d',
            backgroundColor: '#190d0d',
            color: '#f87171',
            fontSize: '11.5px',
            cursor: deleting ? 'not-allowed' : 'pointer',
            opacity: deleting ? 0.6 : 1,
          }}
        >
          {deleting ? 'Deleting...' : 'Delete'}
        </button>
      </div>
    </article>
  );
};
