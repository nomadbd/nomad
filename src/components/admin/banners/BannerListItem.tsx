import React, { useState } from 'react';
import { supabase } from '../../../supabaseClient';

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
  edit_history?: BannerEditEntry[] | null;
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

const getVideoEmbedUrl = (url?: string | null): string | null => {
  if (!url) return null;
  const trimmed = url.trim();
  if (!trimmed) return null;

  const ytMatch = trimmed.match(
    /(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/
  );
  if (ytMatch?.[1]) {
    return `https://www.youtube.com/embed/${ytMatch[1]}`;
  }

  const vimeoMatch = trimmed.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  if (vimeoMatch?.[1]) {
    return `https://player.vimeo.com/video/${vimeoMatch[1]}`;
  }

  if (
    trimmed.includes('facebook.com') ||
    trimmed.includes('fb.watch') ||
    trimmed.includes('fb.gg')
  ) {
    return `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(trimmed)}&show_text=false&width=560`;
  }

  return null;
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
  const embedSrc = getVideoEmbedUrl(item.video_url);
  const historyList = Array.isArray(item.edit_history) ? item.edit_history : [];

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
        backgroundColor: '#0e0e12',
        border: isPinned ? '1px solid #3f3f46' : '1px solid #1f1f25',
        borderRadius: '14px',
        padding: '14px',
        display: 'grid',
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
          <span
            style={{
              fontSize: '11px',
              fontWeight: 600,
              padding: '2px 8px',
              borderRadius: '999px',
              backgroundColor: isActive
                ? 'rgba(74, 222, 128, 0.1)'
                : 'rgba(161, 161, 170, 0.12)',
              color: isActive ? '#4ade80' : '#a1a1aa',
            }}
          >
            {isActive ? '● Active' : '○ Paused'}
          </span>

          {isPinned && (
            <span
              style={{
                fontSize: '11px',
                fontWeight: 600,
                padding: '2px 8px',
                borderRadius: '999px',
                backgroundColor: 'rgba(250, 250, 250, 0.08)',
                color: '#fafafa',
              }}
            >
              Pinned
            </span>
          )}

          <span style={{ fontSize: '11px', color: '#71717a' }}>
            {formatDateTime(item.created_at)}
          </span>
        </div>

        <button
          type="button"
          onClick={handleTogglePin}
          style={{
            padding: '4px 10px',
            borderRadius: '7px',
            border: isPinned ? '1px solid #fafafa' : '1px solid #26262d',
            backgroundColor: isPinned ? '#fafafa' : '#141419',
            color: isPinned ? '#09090b' : '#d4d4d8',
            fontSize: '11px',
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          {isPinned ? 'Unpin' : 'Pin'}
        </button>
      </div>

      <div>
        <div style={{ fontSize: '15px', fontWeight: 600, color: '#fafafa', lineHeight: 1.35 }}>
          {item.title}
        </div>
        {bodyText && (
          <p
            style={{
              margin: '5px 0 0 0',
              fontSize: '12.5px',
              color: '#b4b4bc',
              lineHeight: 1.5,
              whiteSpace: 'pre-line',
            }}
          >
            {bodyText}
          </p>
        )}
      </div>

      {item.video_url &&
        (embedSrc ? (
          <div
            style={{
              width: '100%',
              aspectRatio: '16 / 9',
              borderRadius: '10px',
              overflow: 'hidden',
              border: '1px solid #222229',
              backgroundColor: '#000',
            }}
          >
            <iframe
              src={embedSrc}
              title={item.title || 'Video preview'}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              referrerPolicy="strict-origin-when-cross-origin"
              allowFullScreen
              style={{
                width: '100%',
                height: '100%',
                border: 'none',
                display: 'block',
              }}
            />
          </div>
        ) : (
          <video
            src={item.video_url}
            controls
            playsInline
            style={{
              width: '100%',
              maxHeight: '220px',
              borderRadius: '10px',
              border: '1px solid #222229',
              backgroundColor: '#000',
              display: 'block',
            }}
          />
        ))}

      {!item.video_url && item.image_url && (
        <img
          src={item.image_url}
          alt={item.title}
          style={{
            width: '100%',
            maxHeight: '210px',
            objectFit: 'cover',
            borderRadius: '10px',
            border: '1px solid #222229',
            display: 'block',
          }}
        />
      )}

      {(item.link_url || item.cta_text || item.start_date || item.end_date) && (
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: '8px 14px',
            fontSize: '11px',
            color: '#8e8e99',
          }}
        >
          {(item.start_date || item.end_date) && (
            <span>
              Time: {formatDateTime(item.start_date)} → {formatDateTime(item.end_date)}
            </span>
          )}
          {item.cta_text && <span>Button: {item.cta_text}</span>}
          {item.link_url && (
            <span style={{ wordBreak: 'break-all' }}>Link: {item.link_url}</span>
          )}
        </div>
      )}

      {editingSchedule && (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)',
            gap: '8px',
            padding: '10px',
            borderRadius: '10px',
            backgroundColor: '#131318',
            border: '1px solid #23232b',
          }}
        >
          <div>
            <div style={{ fontSize: '10.5px', color: '#8e8e99', marginBottom: '4px' }}>Start</div>
            <input
              type="datetime-local"
              value={startVal}
              onChange={(e) => setStartVal(e.target.value)}
              style={{
                width: '100%',
                padding: '6px 8px',
                borderRadius: '7px',
                border: '1px solid #27272f',
                backgroundColor: '#0c0c10',
                color: '#f4f4f5',
                fontSize: '11px',
                boxSizing: 'border-box',
              }}
            />
          </div>
          <div>
            <div style={{ fontSize: '10.5px', color: '#8e8e99', marginBottom: '4px' }}>End</div>
            <input
              type="datetime-local"
              value={endVal}
              onChange={(e) => setEndVal(e.target.value)}
              style={{
                width: '100%',
                padding: '6px 8px',
                borderRadius: '7px',
                border: '1px solid #27272f',
                backgroundColor: '#0c0c10',
                color: '#f4f4f5',
                fontSize: '11px',
                boxSizing: 'border-box',
              }}
            />
          </div>
          <div style={{ gridColumn: '1 / -1', display: 'flex', justifyContent: 'flex-end', gap: '6px' }}>
            <button
              type="button"
              onClick={() => setEditingSchedule(false)}
              style={{
                padding: '5px 10px',
                borderRadius: '7px',
                border: '1px solid #27272f',
                backgroundColor: 'transparent',
                color: '#a1a1aa',
                fontSize: '11px',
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
                padding: '5px 11px',
                borderRadius: '7px',
                border: 'none',
                backgroundColor: '#fafafa',
                color: '#09090b',
                fontWeight: 600,
                fontSize: '11px',
                cursor: 'pointer',
              }}
            >
              {saving ? 'Saving...' : 'Save Time'}
            </button>
          </div>
        </div>
      )}

      {showHistory && (
        <div
          style={{
            padding: '10px',
            borderRadius: '10px',
            backgroundColor: '#121217',
            border: '1px solid #222229',
            display: 'grid',
            gap: '8px',
          }}
        >
          <div style={{ fontSize: '11px', fontWeight: 600, color: '#e4e4e7' }}>
            Edit History ({historyList.length})
          </div>
          {historyList.length === 0 ? (
            <div style={{ fontSize: '11px', color: '#71717a' }}>No edits recorded yet.</div>
          ) : (
            historyList
              .slice()
              .reverse()
              .map((entry, idx) => (
                <div
                  key={`${entry.edited_at}-${idx}`}
                  style={{
                    padding: '8px',
                    borderRadius: '8px',
                    backgroundColor: '#0b0b0e',
                    border: '1px solid #1d1d23',
                    fontSize: '11px',
                    color: '#a1a1aa',
                    display: 'grid',
                    gap: '3px',
                  }}
                >
                  <div style={{ color: '#d4d4d8', fontWeight: 500 }}>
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
      )}

      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '6px',
          flexWrap: 'wrap',
          paddingTop: '10px',
          borderTop: '1px solid #19191e',
        }}
      >
        <button
          type="button"
          onClick={() => setShowHistory((v) => !v)}
          style={{
            padding: '5px 9px',
            borderRadius: '7px',
            border: '1px solid #222229',
            backgroundColor: showHistory ? '#1c1c24' : 'transparent',
            color: '#a1a1aa',
            fontSize: '11px',
            cursor: 'pointer',
          }}
        >
          History ({historyList.length})
        </button>

        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => onEdit(item)}
            style={{
              padding: '5px 10px',
              borderRadius: '7px',
              border: '1px solid #2c2c35',
              backgroundColor: '#16161c',
              color: '#fafafa',
              fontSize: '11px',
              fontWeight: 500,
              cursor: 'pointer',
            }}
          >
            Edit
          </button>
          <button
            type="button"
            onClick={() => setEditingSchedule((v) => !v)}
            style={{
              padding: '5px 10px',
              borderRadius: '7px',
              border: '1px solid #26262e',
              backgroundColor: '#131318',
              color: '#d4d4d8',
              fontSize: '11px',
              cursor: 'pointer',
            }}
          >
            Schedule
          </button>
          <button
            type="button"
            onClick={handleToggleActive}
            style={{
              padding: '5px 10px',
              borderRadius: '7px',
              border: '1px solid #26262e',
              backgroundColor: '#131318',
              color: '#d4d4d8',
              fontSize: '11px',
              cursor: 'pointer',
            }}
          >
            {isActive ? 'Disable' : 'Activate'}
          </button>
          <button
            type="button"
            disabled={deleting}
            onClick={handleDelete}
            style={{
              padding: '5px 10px',
              borderRadius: '7px',
              border: '1px solid #3f1d1d',
              backgroundColor: '#1a0e0e',
              color: '#f87171',
              fontSize: '11px',
              cursor: deleting ? 'not-allowed' : 'pointer',
              opacity: deleting ? 0.6 : 1,
            }}
          >
            {deleting ? 'Deleting...' : 'Delete'}
          </button>
        </div>
      </div>
    </article>
  );
};
