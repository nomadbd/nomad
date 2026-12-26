import React, { useState, useEffect, useMemo } from 'react';
import { supabase } from '@/supabaseClient';

interface ProfileMini {
  name?: string | null;
  designation?: string | null;
  avatar_url?: string | null;
}

interface AuditLogItem {
  id: string;
  entity_type: string;
  action_type: string;
  changes?: Record<string, any> | null;
  metadata?: Record<string, any> | null;
  created_at: string;
  user_id?: string | null;
  performed_by?: string | null;
  profiles?: ProfileMini | ProfileMini[] | null;
}

interface AdminActivityLogProps {
  searchQuery?: string;
  selectedEntity?: string;
  isFilterOpen?: boolean;
  onBack?: () => void;
}

function LogAvatar({
  name,
  avatarUrl,
  size = 28,
}: {
  name: string;
  avatarUrl?: string | null;
  size?: number;
}) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [avatarUrl]);

  const cleanUrl = avatarUrl?.trim() || null;
  const initial = (name || '?').trim().charAt(0).toUpperCase() || '?';

  if (cleanUrl && !imgFailed) {
    return (
      <img
        src={cleanUrl}
        alt={name}
        onError={() => setImgFailed(true)}
        style={{
          width: `${size}px`,
          height: `${size}px`,
          borderRadius: '9999px',
          objectFit: 'cover',
          border: '1px solid rgba(255, 255, 255, 0.18)',
          flexShrink: 0,
          display: 'inline-block',
          backgroundColor: '#18181b',
        }}
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      style={{
        width: `${size}px`,
        height: `${size}px`,
        borderRadius: '9999px',
        backgroundColor: 'rgba(255, 255, 255, 0.08)',
        border: '1px solid rgba(255, 255, 255, 0.15)',
        color: '#f8fafc',
        fontSize: `${Math.max(9, Math.floor(size * 0.45))}px`,
        fontWeight: 700,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
        lineHeight: 1,
      }}
    >
      {initial}
    </span>
  );
}

export default function AdminActivityLog({
  searchQuery = '',
  selectedEntity = 'ALL',
  isFilterOpen = false,
}: AdminActivityLogProps) {
  const [logs, setLogs] = useState<AuditLogItem[]>([]);
  const [creatorMap, setCreatorMap] = useState<Record<string, ProfileMini>>({});
  const [loading, setLoading] = useState<boolean>(true);
  const [debugError, setDebugError] = useState<string | null>(null);
  const [activeEntity, setActiveEntity] = useState<string>(selectedEntity);

  useEffect(() => {
    setActiveEntity(selectedEntity);
  }, [selectedEntity]);

  useEffect(() => {
    fetchDeletionLogs();

    const channel = supabase
      .channel('admin_deletion_logs_global')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'audit_logs' },
        (payload) => {
          if (
            payload.new &&
            payload.new.action_type &&
            String(payload.new.action_type).toUpperCase().includes('DELETE')
          ) {
            fetchDeletionLogs();
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const fetchDeletionLogs = async () => {
    setLoading(true);
    setDebugError(null);
    try {
      const { data, error } = await supabase
        .from('audit_logs')
        .select(
          `
          *,
          profiles:user_id (
            name,
            designation,
            avatar_url
          )
        `
        )
        .ilike('action_type', '%DELETE%')
        .order('created_at', { ascending: false })
        .limit(100);

      if (error) {
        throw new Error(`Supabase Error [${error.code}]: ${error.message}`);
      }

      const rows = (data as unknown as AuditLogItem[]) || [];
      setLogs(rows);

      const profileIds = new Set<string>();
      rows.forEach((row) => {
        if (row.performed_by) profileIds.add(row.performed_by);
        if (row.user_id) profileIds.add(row.user_id);
        const oldObj = row.changes?.old || row.changes || {};
        if (oldObj?.created_by) profileIds.add(String(oldObj.created_by));
      });

      if (profileIds.size > 0) {
        const { data: profs } = await supabase
          .from('profiles')
          .select('id, name, designation, avatar_url')
          .in('id', Array.from(profileIds));

        if (profs) {
          const map: Record<string, ProfileMini> = {};
          profs.forEach((p: any) => {
            map[p.id] = {
              name: p.name,
              designation: p.designation,
              avatar_url: p.avatar_url,
            };
          });
          setCreatorMap(map);
        }
      }
    } catch (err: any) {
      setDebugError(err.message || 'Unknown error occurred while fetching deletion logs.');
    } finally {
      setLoading(false);
    }
  };

  const formatDateTime = (dateStr: string) => {
    const d = new Date(dateStr);
    if (Number.isNaN(d.getTime())) return 'N/A';
    return d.toLocaleString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
  };

  const getDeleterProfile = (log: AuditLogItem): ProfileMini => {
    const actorId = log.performed_by || log.user_id;
    if (actorId && creatorMap[actorId]) {
      return creatorMap[actorId];
    }
    const profileObj = Array.isArray(log.profiles) ? log.profiles[0] : log.profiles;
    return {
      name: profileObj?.name || 'UNKNOWN USER',
      designation: profileObj?.designation || 'N/A',
      avatar_url: profileObj?.avatar_url || null,
    };
  };

  const entityPills = useMemo(() => {
    const unique = Array.from(
      new Set(
        logs
          .map((log) => (log.entity_type || '').trim().toUpperCase())
          .filter(Boolean)
      )
    );
    return ['ALL', ...unique];
  }, [logs]);

  const normalizedQuery = searchQuery.toLowerCase().trim();

  const filteredLogs = logs.filter((log) => {
    const deleter = getDeleterProfile(log);
    const oldData = log.changes?.old || log.changes || {};

    const matchesSearch =
      !normalizedQuery ||
      (log.action_type || '').toLowerCase().includes(normalizedQuery) ||
      (log.entity_type || '').toLowerCase().includes(normalizedQuery) ||
      (deleter?.name || '').toLowerCase().includes(normalizedQuery) ||
      (deleter?.designation || '').toLowerCase().includes(normalizedQuery) ||
      String(oldData?.name || '').toLowerCase().includes(normalizedQuery) ||
      String(oldData?.token || '').toLowerCase().includes(normalizedQuery) ||
      String(oldData?.path || '').toLowerCase().includes(normalizedQuery) ||
      String(oldData?.reference || '').toLowerCase().includes(normalizedQuery) ||
      String(oldData?.content || '').toLowerCase().includes(normalizedQuery) ||
      String(oldData?.category || '').toLowerCase().includes(normalizedQuery);

    const matchesEntity =
      activeEntity === 'ALL' ||
      (log.entity_type || '').trim().toUpperCase() === activeEntity.toUpperCase();

    return matchesSearch && matchesEntity;
  });

  const emptyLines = normalizedQuery || activeEntity !== 'ALL'
    ? ['NO', 'LOGS', 'FOUND']
    : ['NO', 'ACTIVITY', 'YET'];

  return (
    <div
      style={{
        width: '100%',
        maxWidth: '100%',
        margin: '0 auto',
        color: '#f1f5f9',
        fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
        boxSizing: 'border-box',
        padding: '12px 16px',
        overflowX: 'hidden',
      }}
    >
      {isFilterOpen && (
        <div
          style={{
            display: 'flex',
            gap: '8px',
            marginBottom: '16px',
            overflowX: 'auto',
            whiteSpace: 'nowrap',
            paddingBottom: '4px',
            scrollbarWidth: 'none',
            WebkitOverflowScrolling: 'touch',
          }}
        >
          {entityPills.map((entity) => {
            const isActive = activeEntity === entity;
            return (
              <button
                key={entity}
                type="button"
                onClick={() => setActiveEntity(entity)}
                style={{
                  backgroundColor: isActive ? 'rgba(255, 255, 255, 0.12)' : '#0c0c0e',
                  color: isActive ? '#f8fafc' : '#94a3b8',
                  border: `1px solid ${
                    isActive ? 'rgba(255, 255, 255, 0.24)' : 'rgba(255, 255, 255, 0.08)'
                  }`,
                  borderRadius: '999px',
                  padding: '6px 14px',
                  fontSize: '11px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  letterSpacing: '0.5px',
                  flexShrink: 0,
                  transition: 'background-color 0.2s ease, color 0.2s ease, border-color 0.2s ease',
                  outline: 'none',
                }}
              >
                {entity === 'ALL' ? 'ALL ITEMS' : entity.replace(/_/g, ' ')}
              </button>
            );
          })}
        </div>
      )}

      {debugError && (
        <div
          style={{
            backgroundColor: 'rgba(239, 68, 68, 0.1)',
            border: '1px solid rgba(239, 68, 68, 0.3)',
            borderRadius: '10px',
            padding: '14px',
            marginBottom: '16px',
            color: '#f87171',
            fontSize: '11px',
            wordBreak: 'break-all',
          }}
        >
          <strong style={{ display: 'block', marginBottom: '4px', textTransform: 'uppercase' }}>
            ⚠️ Debug Error:
          </strong>
          {debugError}
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', width: '100%', boxSizing: 'border-box' }}>
        {loading ? (
          <div style={{ textAlign: 'center', padding: '40px 0', color: '#94a3b8', fontSize: '12px', letterSpacing: '1px' }}>
            LOADING DELETION LOGS...
          </div>
        ) : filteredLogs.length === 0 ? (
          <div
            style={{
              padding: '72px 8px',
              textAlign: 'left',
              textTransform: 'uppercase',
              fontWeight: 900,
              fontSize: 'clamp(40px, 12vw, 64px)',
              lineHeight: 0.94,
              letterSpacing: '-0.03em',
              color: '#2b2b2e',
              userSelect: 'none',
            }}
          >
            {emptyLines.map((line) => (
              <div key={line}>{line}</div>
            ))}
          </div>
        ) : (
          filteredLogs.map((log) => {
            const deleter = getDeleterProfile(log);
            const adminName = deleter.name || 'UNKNOWN USER';
            const adminDesignation = deleter.designation || 'N/A';
            const adminAvatar = deleter.avatar_url || null;

            const oldData = log.changes?.old || log.changes || {};
            const isInviteDelete =
              (log.entity_type || '').toUpperCase().includes('INVITE') ||
              (log.action_type || '').toUpperCase().includes('INVITE');

            const creatorProfile =
              oldData?.created_by && creatorMap[String(oldData.created_by)]
                ? creatorMap[String(oldData.created_by)]
                : null;

            return (
              <div
                key={log.id}
                style={{
                  backgroundColor: '#0c0c0e',
                  border: '1px solid rgba(239, 68, 68, 0.15)',
                  borderRadius: '16px',
                  padding: '20px 24px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '14px',
                  boxShadow: '0 12px 32px rgba(0, 0, 0, 0.4)',
                  boxSizing: 'border-box',
                  width: '100%',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '11px', flexWrap: 'wrap', gap: '8px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span
                      style={{
                        fontSize: '9px',
                        fontWeight: 700,
                        padding: '3px 8px',
                        borderRadius: '6px',
                        backgroundColor: 'rgba(239, 68, 68, 0.1)',
                        color: '#f87171',
                        border: '1px solid rgba(239, 68, 68, 0.25)',
                        textTransform: 'uppercase',
                        letterSpacing: '0.5px',
                      }}
                    >
                      {log.action_type}
                    </span>
                    <span style={{ color: '#cbd5e1', fontWeight: 600, textTransform: 'uppercase', fontSize: '12px' }}>
                      {log.entity_type}
                    </span>
                  </div>
                  <span style={{ color: '#64748b', fontSize: '11px' }}>
                    {formatDateTime(log.created_at)}
                  </span>
                </div>

                {oldData && typeof oldData === 'object' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '12px', color: '#cbd5e1', padding: '4px 0' }}>
                    <div style={{ color: '#64748b', fontSize: '10px', textTransform: 'uppercase', letterSpacing: '0.5px', fontWeight: 600, marginBottom: '2px' }}>
                      Deleted Item Data:
                    </div>

                    {isInviteDelete && (
                      <>
                        {(oldData.path || oldData.token) && (
                          <div>
                            <strong>Invite Link:</strong>{' '}
                            {oldData.path || `/invite/${oldData.token}`}
                          </div>
                        )}
                        <div>
                          <strong>Terms:</strong> COMM {oldData.commission_rate ?? 0}% · DISC {oldData.discount_percent ?? 0}%
                        </div>
                        {oldData.created_at && (
                          <div>
                            <strong>Created At:</strong> {formatDateTime(oldData.created_at)}
                          </div>
                        )}
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                          <strong>Created By:</strong>
                          {creatorProfile ? (
                            <>
                              <LogAvatar
                                name={creatorProfile.name || 'UNNAMED'}
                                avatarUrl={creatorProfile.avatar_url}
                                size={16}
                              />
                              <span>
                                {creatorProfile.name || 'UNNAMED'} ({creatorProfile.designation || 'N/A'})
                              </span>
                            </>
                          ) : (
                            <span>{oldData.created_by || 'UNKNOWN'}</span>
                          )}
                        </div>
                      </>
                    )}

                    {oldData.content && <div><strong>Content:</strong> {oldData.content}</div>}
                    {oldData.reference && <div style={{ color: '#38bdf8' }}><strong>Reference:</strong> {oldData.reference}</div>}
                    {oldData.name && <div><strong>Name:</strong> {oldData.name}</div>}
                    {oldData.category && <div style={{ color: '#94a3b8' }}><strong>Category:</strong> {oldData.category}</div>}
                  </div>
                )}

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    paddingTop: '12px',
                    borderTop: '1px solid rgba(255, 255, 255, 0.04)',
                  }}
                >
                  <LogAvatar name={adminName} avatarUrl={adminAvatar} size={30} />
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                    <div style={{ fontSize: '13px', fontWeight: 600, color: '#f8fafc', textTransform: 'uppercase' }}>
                      {adminName}
                    </div>
                    <div style={{ fontSize: '11px', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                      {adminDesignation}
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
