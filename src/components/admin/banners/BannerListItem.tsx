import React, { useEffect, useState } from 'react';
import { supabase } from '@/supabaseClient';
import { EditIcon, PinIcon, HistoryIcon, CloseIcon } from '@/components/icons';
import {
  BANNERS_TABLE,
  PINNED_SORT_ORDER,
  PROFILES_FETCH_LIMIT,
  PROFILES_TABLE,
} from '@/components/admin/banners/bannerConstants';
import {
  BannerRecord,
  ProfileInfo,
} from '@/components/admin/banners/bannerTypes';
import {
  formatDateOnly,
  formatDateTime,
  formatTimeOnly,
  toDatetimeLocalInput,
} from '@/components/admin/banners/bannerDateHelpers';
import {
  buildHistoryChain,
  getInitials,
  parseEditHistory,
  resolveHistoryEditor,
} from '@/components/admin/banners/bannerHistoryHelpers';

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
  const [localSortOrder, setLocalSortOrder] = useState<number | null | undefined>(
    item.sort_order
  );
  const [localActive, setLocalActive] = useState<boolean>(item.is_active ?? true);
  const [profilesById, setProfilesById] = useState<Record<string, ProfileInfo>>({});
  const [profilesByEmail, setProfilesByEmail] = useState<Record<string, ProfileInfo>>({});
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [currentUserEmail, setCurrentUserEmail] = useState<string | null>(null);
  const [startVal, setStartVal] = useState<string>(toDatetimeLocalInput(item.start_date));
  const [endVal, setEndVal] = useState<string>(toDatetimeLocalInput(item.end_date));
  const [saving, setSaving] = useState<boolean>(false);
  const [deleting, setDeleting] = useState<boolean>(false);

  useEffect(() => {
    setLocalSortOrder(item.sort_order);
  }, [item.sort_order, item.id]);

  useEffect(() => {
    setLocalActive(item.is_active ?? true);
  }, [item.is_active, item.id]);

  const isPinned = Number(localSortOrder) === PINNED_SORT_ORDER;
  const bodyText = item.article_body || item.subtitle || '';
  const historyList = parseEditHistory(item.edit_history);

  useEffect(() => {
    if (!showHistory) return;

    let active = true;

    const loadProfiles = async () => {
      const ids = new Set<string>();
      const emails = new Set<string>();

      historyList.forEach((e) => {
        if (e.edited_by) ids.add(String(e.edited_by));
        if (e.editor_id) ids.add(String(e.editor_id));
        if (e.user_id) ids.add(String(e.user_id));
        if (e.performed_by) ids.add(String(e.performed_by));
        if (e.editor_email) emails.add(String(e.editor_email).toLowerCase());
      });

      if (item.updated_by) ids.add(String(item.updated_by));
      if (item.created_by) ids.add(String(item.created_by));

      const { data: authData } = await supabase.auth.getUser();
      const authUid = authData?.user?.id || null;
      const authEmail = authData?.user?.email ? authData.user.email.toLowerCase() : null;

      if (active) {
        if (authUid) {
          setCurrentUserId(authUid);
          ids.add(authUid);
        }
        if (authEmail) {
          setCurrentUserEmail(authEmail);
          emails.add(authEmail);
        }
      }

      const mergeRows = (rows: ProfileInfo[]) => {
        if (!active || !rows.length) return;
        const nextIdMap: Record<string, ProfileInfo> = {};
        const nextEmailMap: Record<string, ProfileInfo> = {};
        rows.forEach((row) => {
          if (row.id) nextIdMap[row.id] = row;
          if (row.email) nextEmailMap[row.email.toLowerCase()] = row;
        });
        setProfilesById((prev) => ({ ...prev, ...nextIdMap }));
        setProfilesByEmail((prev) => ({ ...prev, ...nextEmailMap }));
      };

      if (ids.size > 0) {
        const { data, error } = await supabase
          .from(PROFILES_TABLE)
          .select('id, name, designation, avatar_url, role, email')
          .in('id', Array.from(ids));

        if (!error && data && data.length > 0) {
          mergeRows(data as ProfileInfo[]);
          return;
        }
      }

      if (emails.size > 0) {
        const { data: emailRows, error: emailErr } = await supabase
          .from(PROFILES_TABLE)
          .select('id, name, designation, avatar_url, role, email')
          .in('email', Array.from(emails));

        if (!emailErr && emailRows && emailRows.length > 0) {
          mergeRows(emailRows as ProfileInfo[]);
          return;
        }
      }

      const { data: allRows } = await supabase
        .from(PROFILES_TABLE)
        .select('id, name, designation, avatar_url, role, email')
        .limit(PROFILES_FETCH_LIMIT);

      if (allRows && allRows.length > 0) {
        mergeRows(allRows as ProfileInfo[]);
      }
    };

    loadProfiles();

    return () => {
      active = false;
    };
  }, [showHistory, item.id, item.updated_by, item.created_by, historyList.length]);

  const chainEntries = buildHistoryChain(
    item,
    historyList,
    currentUserId,
    currentUserEmail
  );

  const handleTogglePin = async () => {
    const nextSort = isPinned ? null : PINNED_SORT_ORDER;
    setLocalSortOrder(nextSort);
    await supabase.from(BANNERS_TABLE).update({ sort_order: nextSort }).eq('id', item.id);
  };

  const handleToggleActive = async () => {
    const nextActive = !localActive;
    setLocalActive(nextActive);
    await supabase.from(BANNERS_TABLE).update({ is_active: nextActive }).eq('id', item.id);
  };

  const handleSaveSchedule = async () => {
    setSaving(true);
    await supabase
      .from(BANNERS_TABLE)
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
      await supabase.from(BANNERS_TABLE).delete().eq('id', item.id);
      onChanged();
    } finally {
      setDeleting(false);
    }
  };

  return (
    <article
      style={{
        backgroundColor: '#0b0b0e',
        borderTop: 'none',
        borderRight: 'none',
        borderBottom: '1px solid #1b1b20',
        borderLeft: isPinned ? '3px solid #4ade80' : 'none',
        borderRadius: 0,
        padding: '18px 16px',
        display: 'grid',
        gap: '12px',
        boxSizing: 'border-box',
        width: '100%',
        minWidth: 0,
        maxWidth: '100%',
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          gap: '8px',
          minWidth: 0,
        }}
      >
        {showHistory ? (
          <span style={{ fontSize: '12px', fontWeight: 600, color: '#e4e4e7' }}>
            History ({historyList.length})
          </span>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', minWidth: 0 }}>
            <span style={{ fontSize: '11.5px', color: '#a1a1aa', lineHeight: 1.3 }}>
              {formatDateOnly(item.created_at)}
            </span>
            <span style={{ fontSize: '11px', color: '#71717a', lineHeight: 1.3 }}>
              {formatTimeOnly(item.created_at)}
            </span>
          </div>
        )}

        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexShrink: 0 }}>
          {!showHistory && (
            <>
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
                  color: '#a1a1aa',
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
                  color: isPinned ? '#4ade80' : '#a1a1aa',
                }}
              >
                <PinIcon size={15} color="currentColor" />
              </button>
            </>
          )}

          <button
            type="button"
            onClick={() => setShowHistory((v) => !v)}
            aria-label={showHistory ? 'Close history' : 'Open history'}
            title={showHistory ? 'Close' : `History (${historyList.length})`}
            style={{
              background: 'none',
              border: 'none',
              padding: '4px',
              margin: 0,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#a1a1aa',
            }}
          >
            {showHistory ? (
              <CloseIcon size={15} color="currentColor" />
            ) : (
              <HistoryIcon size={15} stroke="currentColor" />
            )}
          </button>
        </div>
      </div>

      {showHistory ? (
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            overflowX: 'auto',
            padding: '10px 4px',
            WebkitOverflowScrolling: 'touch',
            minWidth: 0,
            maxWidth: '100%',
          }}
        >
          {chainEntries.map((entry, idx) => {
            const { name, designation, avatarUrl } = resolveHistoryEditor(
              entry,
              item,
              profilesById,
              profilesByEmail,
              currentUserId,
              currentUserEmail
            );
            const entryText = (entry.body ?? entry.article_body ?? entry.subtitle ?? '').trim();
            const hasNext = idx < chainEntries.length - 1;

            return (
              <React.Fragment key={`${entry.edited_at}-${idx}`}>
                <div
                  style={{
                    display: 'inline-flex',
                    flexDirection: 'column',
                    alignItems: 'flex-start',
                    gap: '6px',
                    flexShrink: 0,
                    maxWidth: '250px',
                    minWidth: '185px',
                    padding: '10px',
                    borderRadius: '10px',
                    backgroundColor: '#101015',
                    border: '1px solid #1e1e26',
                  }}
                >
                  <div
                    style={{
                      fontSize: '10.5px',
                      color: '#a1a1aa',
                      lineHeight: 1.35,
                      width: '100%',
                      borderBottom: '1px solid #1b1b22',
                      paddingBottom: '4px',
                    }}
                  >
                    {formatDateTime(entry.edited_at)}
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '6px',
                      width: '100%',
                      fontSize: '11.5px',
                      lineHeight: 1.45,
                    }}
                  >
                    {entry.title && (
                      <div style={{ wordBreak: 'break-word', overflowWrap: 'anywhere' }}>
                        <span style={{ color: '#71717a', fontSize: '10px' }}>Title: </span>
                        <span style={{ color: '#e4e4e7', fontWeight: 500 }}>{entry.title}</span>
                      </div>
                    )}

                    {entryText && (
                      <div
                        style={{
                          whiteSpace: 'pre-line',
                          wordBreak: 'break-word',
                          overflowWrap: 'anywhere',
                        }}
                      >
                        <span style={{ color: '#71717a', fontSize: '10px' }}>Text: </span>
                        <span style={{ color: '#d4d4d8' }}>{entryText}</span>
                      </div>
                    )}

                    {entry.image_url && (
                      <div
                        style={{
                          width: '100%',
                          display: 'flex',
                          justifyContent: 'center',
                          backgroundColor: '#09090c',
                          borderRadius: '8px',
                          border: '1px solid #1e1e26',
                          overflow: 'hidden',
                        }}
                      >
                        <img
                          src={entry.image_url}
                          alt={entry.title || 'History image'}
                          style={{
                            maxWidth: '100%',
                            width: 'auto',
                            height: 'auto',
                            maxHeight: '220px',
                            objectFit: 'contain',
                            display: 'block',
                          }}
                        />
                      </div>
                    )}

                    {entry.video_url && (
                      <div
                        style={{
                          width: '100%',
                          display: 'flex',
                          justifyContent: 'center',
                          backgroundColor: '#000',
                          borderRadius: '8px',
                          border: '1px solid #1e1e26',
                          overflow: 'hidden',
                        }}
                      >
                        <video
                          src={entry.video_url}
                          controls
                          playsInline
                          preload="metadata"
                          style={{
                            maxWidth: '100%',
                            width: 'auto',
                            height: 'auto',
                            maxHeight: '220px',
                            objectFit: 'contain',
                            display: 'block',
                          }}
                        />
                      </div>
                    )}

                    {entry.cta_text && (
                      <div style={{ wordBreak: 'break-word', overflowWrap: 'anywhere' }}>
                        <span style={{ color: '#71717a', fontSize: '10px' }}>Button: </span>
                        <span style={{ color: '#d4d4d8' }}>{entry.cta_text}</span>
                      </div>
                    )}

                    {entry.link_url && (
                      <div style={{ wordBreak: 'break-word', overflowWrap: 'anywhere' }}>
                        <span style={{ color: '#71717a', fontSize: '10px' }}>Link: </span>
                        <span style={{ color: '#a1a1aa' }}>{entry.link_url}</span>
                      </div>
                    )}
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      width: '100%',
                      borderTop: '1px solid #1b1b22',
                      paddingTop: '6px',
                      marginTop: '2px',
                    }}
                  >
                    {avatarUrl ? (
                      <img
                        src={avatarUrl}
                        alt={name}
                        style={{
                          width: '26px',
                          height: '26px',
                          borderRadius: '50%',
                          objectFit: 'cover',
                          border: '1px solid #27272f',
                          flexShrink: 0,
                          backgroundColor: '#09090c',
                        }}
                      />
                    ) : (
                      <div
                        aria-hidden="true"
                        style={{
                          width: '26px',
                          height: '26px',
                          borderRadius: '50%',
                          backgroundColor: '#18181f',
                          border: '1px solid #27272f',
                          color: '#d4d4d8',
                          fontSize: '10px',
                          fontWeight: 600,
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                        }}
                      >
                        {getInitials(name)}
                      </div>
                    )}

                    <div
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '1px',
                        minWidth: 0,
                      }}
                    >
                      <span
                        style={{
                          fontSize: '11px',
                          fontWeight: 600,
                          color: '#e4e4e7',
                          wordBreak: 'break-word',
                          overflowWrap: 'anywhere',
                        }}
                      >
                        {name}
                      </span>
                      <span
                        style={{
                          fontSize: '10.5px',
                          color: '#a1a1aa',
                          wordBreak: 'break-word',
                          overflowWrap: 'anywhere',
                        }}
                      >
                        {designation}
                      </span>
                    </div>
                  </div>
                </div>

                {hasNext && (
                  <span
                    aria-hidden="true"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      padding: '44px 10px 0',
                      fontSize: '14px',
                      color: '#a1a1aa',
                      flexShrink: 0,
                    }}
                  >
                    &gt;
                  </span>
                )}
              </React.Fragment>
            );
          })}
        </div>
      ) : (
        <>
          <div style={{ display: 'grid', gap: '6px', minWidth: 0 }}>
            {item.title && (
              <div
                style={{
                  fontSize: '16px',
                  fontWeight: 600,
                  color: '#fafafa',
                  lineHeight: 1.35,
                  letterSpacing: '-0.01em',
                  wordBreak: 'break-word',
                  overflowWrap: 'anywhere',
                }}
              >
                {item.title}
              </div>
            )}
            {bodyText && (
              <p
                style={{
                  margin: 0,
                  fontSize: '13px',
                  color: '#a1a1aa',
                  lineHeight: 1.55,
                  whiteSpace: 'pre-line',
                  wordBreak: 'break-word',
                  overflowWrap: 'anywhere',
                }}
              >
                {bodyText}
              </p>
            )}
          </div>

          {item.image_url && (
            <div
              style={{
                width: '100%',
                minWidth: 0,
                display: 'flex',
                justifyContent: 'center',
                backgroundColor: '#09090c',
                borderRadius: 0,
                borderTop: '1px solid #222229',
                borderBottom: '1px solid #222229',
                borderLeft: 'none',
                borderRight: 'none',
                overflow: 'hidden',
              }}
            >
              <img
                src={item.image_url}
                alt={item.title || 'Banner image'}
                style={{
                  maxWidth: '100%',
                  width: '100%',
                  height: 'auto',
                  maxHeight: '420px',
                  objectFit: 'contain',
                  display: 'block',
                }}
              />
            </div>
          )}

          {item.video_url && (
            <div
              style={{
                width: '100%',
                minWidth: 0,
                display: 'flex',
                justifyContent: 'center',
                backgroundColor: '#000',
                borderRadius: 0,
                borderTop: '1px solid #222229',
                borderBottom: '1px solid #222229',
                borderLeft: 'none',
                borderRight: 'none',
                overflow: 'hidden',
              }}
            >
              <video
                src={item.video_url}
                controls
                playsInline
                preload="metadata"
                style={{
                  maxWidth: '100%',
                  width: '100%',
                  height: 'auto',
                  maxHeight: '420px',
                  objectFit: 'contain',
                  display: 'block',
                }}
              />
            </div>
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
                minWidth: 0,
              }}
            >
              {(item.start_date || item.end_date) && (
                <div style={{ wordBreak: 'break-word', overflowWrap: 'anywhere' }}>
                  Schedule: {formatDateTime(item.start_date)} → {formatDateTime(item.end_date)}
                </div>
              )}
              {item.cta_text && (
                <div style={{ wordBreak: 'break-word', overflowWrap: 'anywhere' }}>
                  Button: <span style={{ color: '#d4d4d8' }}>{item.cta_text}</span>
                </div>
              )}
              {item.link_url && (
                <div style={{ wordBreak: 'break-word', overflowWrap: 'anywhere' }}>
                  Link: <span style={{ color: '#a1a1aa' }}>{item.link_url}</span>
                </div>
              )}
            </div>
          )}

          {editingSchedule && (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
                gap: '10px',
                padding: '12px',
                borderRadius: '12px',
                backgroundColor: '#111116',
                border: '1px solid #24242c',
                minWidth: 0,
              }}
            >
              <div style={{ minWidth: 0 }}>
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
              <div style={{ minWidth: 0 }}>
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
                  border: localActive
                    ? '1px solid rgba(34, 197, 94, 0.35)'
                    : '1px solid #27272f',
                  backgroundColor: localActive
                    ? 'rgba(34, 197, 94, 0.12)'
                    : '#121217',
                  color: localActive ? '#4ade80' : '#a1a1aa',
                  fontSize: '11.5px',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                {localActive ? '● Active' : '○ Paused'}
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
        </>
      )}
    </article>
  );
};
