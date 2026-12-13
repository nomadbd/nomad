import React, { useEffect, useMemo, useState } from 'react';
import { supabase } from '@/supabaseClient';

export type ApplicationStatus =
  | 'PENDING'
  | 'REVIEWING'
  | 'INVITED'
  | 'APPROVED'
  | 'REJECTED';

export interface PartnerApplicationItem {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  preferred_slug: string;
  platform_name: string;
  platform_url: string;
  channel_type: string | null;
  audience_size: string | null;
  location: string | null;
  notes: string | null;
  terms_accepted: boolean;
  status: ApplicationStatus;
  admin_notes: string | null;
  invited_partner_id: string | null;
  reviewed_at: string | null;
  created_at: string;
}

export interface InvitePrefillPayload {
  applicationId: string;
  recipientName: string;
  email: string;
  phone: string;
  preferredSlug: string;
}

interface PartnerApplicationsInboxProps {
  searchQuery?: string;
  onClose?: () => void;
  onStartInvite: (payload: InvitePrefillPayload) => void;
  lastInvitedApplicationId?: string | null;
  onInviteHandled?: () => void;
}

const STATUS_OPTIONS: Array<'ALL' | ApplicationStatus> = [
  'ALL',
  'PENDING',
  'REVIEWING',
  'INVITED',
  'APPROVED',
  'REJECTED',
];

const ACTION_STATUSES: ApplicationStatus[] = [
  'PENDING',
  'REVIEWING',
  'APPROVED',
  'REJECTED',
];

export const PartnerApplicationsInbox: React.FC<PartnerApplicationsInboxProps> = ({
  searchQuery = '',
  onClose,
  onStartInvite,
  lastInvitedApplicationId,
  onInviteHandled,
}) => {
  const [applications, setApplications] = useState<PartnerApplicationItem[]>([]);
  const [statusFilter, setStatusFilter] = useState<'ALL' | ApplicationStatus>('ALL');
  const [loading, setLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [notesDrafts, setNotesDrafts] = useState<Record<string, string>>({});

  const fetchApplications = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const { data, error } = await supabase
        .from('partner_applications')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;

      const list = (data || []) as PartnerApplicationItem[];
      setApplications(list);

      const initialNotes: Record<string, string> = {};
      list.forEach((item) => {
        initialNotes[item.id] = item.admin_notes || '';
      });
      setNotesDrafts(initialNotes);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to load partner applications.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchApplications();
  }, []);

  useEffect(() => {
    if (!lastInvitedApplicationId) return;

    const markInvited = async () => {
      try {
        const nowIso = new Date().toISOString();
        const { error } = await supabase
          .from('partner_applications')
          .update({
            status: 'INVITED',
            reviewed_at: nowIso,
          })
          .eq('id', lastInvitedApplicationId);

        if (error) throw error;

        setApplications((prev) =>
          prev.map((app) =>
            app.id === lastInvitedApplicationId
              ? { ...app, status: 'INVITED', reviewed_at: nowIso }
              : app
          )
        );
      } catch (err) {
        console.error('Failed to update application status to INVITED:', err);
      } finally {
        if (onInviteHandled) {
          onInviteHandled();
        }
      }
    };

    markInvited();
  }, [lastInvitedApplicationId, onInviteHandled]);

  const handleStatusChange = async (appId: string, nextStatus: ApplicationStatus) => {
    setSavingId(appId);
    setErrorMsg(null);
    try {
      const nowIso = new Date().toISOString();
      const { error } = await supabase
        .from('partner_applications')
        .update({
          status: nextStatus,
          reviewed_at: nowIso,
        })
        .eq('id', appId);

      if (error) throw error;

      setApplications((prev) =>
        prev.map((item) =>
          item.id === appId
            ? { ...item, status: nextStatus, reviewed_at: nowIso }
            : item
        )
      );
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to update status.');
    } finally {
      setSavingId(null);
    }
  };

  const handleSaveNotes = async (appId: string) => {
    setSavingId(appId);
    setErrorMsg(null);
    try {
      const noteValue = notesDrafts[appId] ?? '';
      const nowIso = new Date().toISOString();
      const { error } = await supabase
        .from('partner_applications')
        .update({
          admin_notes: noteValue.trim() || null,
          reviewed_at: nowIso,
        })
        .eq('id', appId);

      if (error) throw error;

      setApplications((prev) =>
        prev.map((item) =>
          item.id === appId
            ? {
                ...item,
                admin_notes: noteValue.trim() || null,
                reviewed_at: nowIso,
              }
            : item
        )
      );
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to save admin notes.');
    } finally {
      setSavingId(null);
    }
  };

  const filteredApplications = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return applications.filter((app) => {
      if (statusFilter !== 'ALL' && app.status !== statusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        app.full_name.toLowerCase().includes(q) ||
        app.email.toLowerCase().includes(q) ||
        (app.phone || '').toLowerCase().includes(q) ||
        app.preferred_slug.toLowerCase().includes(q) ||
        app.platform_name.toLowerCase().includes(q)
      );
    });
  }, [applications, statusFilter, searchQuery]);

  const pendingCount = useMemo(
    () => applications.filter((a) => a.status === 'PENDING').length,
    [applications]
  );

  return (
    <div
      style={{
        backgroundColor: '#09090b',
        border: '1px solid #27272a',
        borderRadius: '8px',
        padding: '16px',
        marginBottom: '14px',
        color: '#ffffff',
        fontFamily: 'monospace, sans-serif',
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '12px',
          gap: '8px',
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ fontSize: '11px', fontWeight: 700, letterSpacing: '1px' }}>
            APPLICATIONS INBOX ({applications.length})
          </span>
          <span
            style={{
              fontSize: '10px',
              padding: '2px 7px',
              borderRadius: '999px',
              backgroundColor: '#18181b',
              border: '1px solid #27272a',
              color: '#e4e4e7',
            }}
          >
            {pendingCount} PENDING
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <button
            type="button"
            onClick={fetchApplications}
            style={{
              backgroundColor: 'transparent',
              border: '1px solid #27272a',
              color: '#a1a1aa',
              fontSize: '10px',
              padding: '4px 9px',
              borderRadius: '4px',
              cursor: 'pointer',
            }}
          >
            REFRESH
          </button>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              style={{
                backgroundColor: '#ffffff',
                border: '1px solid #ffffff',
                color: '#000000',
                fontSize: '10px',
                fontWeight: 700,
                padding: '4px 10px',
                borderRadius: '4px',
                cursor: 'pointer',
              }}
            >
              CLOSE
            </button>
          )}
        </div>
      </div>

      <div
        style={{
          display: 'flex',
          gap: '6px',
          overflowX: 'auto',
          paddingBottom: '10px',
          marginBottom: '12px',
          borderBottom: '1px solid #18181b',
        }}
      >
        {STATUS_OPTIONS.map((st) => {
          const active = statusFilter === st;
          return (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              style={{
                backgroundColor: active ? '#ffffff' : 'transparent',
                color: active ? '#000000' : '#a1a1aa',
                border: `1px solid ${active ? '#ffffff' : '#27272a'}`,
                fontSize: '10px',
                fontWeight: 700,
                padding: '4px 10px',
                borderRadius: '4px',
                cursor: 'pointer',
                whiteSpace: 'nowrap',
              }}
            >
              {st}
            </button>
          );
        })}
      </div>

      {errorMsg && (
        <div
          style={{
            backgroundColor: '#190606',
            border: '1px solid #4c1414',
            color: '#f87171',
            fontSize: '11px',
            padding: '10px 12px',
            borderRadius: '6px',
            marginBottom: '12px',
          }}
        >
          {errorMsg}
        </div>
      )}

      {loading ? (
        <div style={{ fontSize: '11px', color: '#71717a', padding: '16px 0' }}>
          LOADING APPLICATIONS...
        </div>
      ) : filteredApplications.length === 0 ? (
        <div style={{ fontSize: '11px', color: '#71717a', padding: '20px 0', textAlign: 'center' }}>
          NO PARTNER APPLICATIONS FOUND.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {filteredApplications.map((app) => {
            const isBusy = savingId === app.id;
            return (
              <div
                key={app.id}
                style={{
                  backgroundColor: '#050505',
                  border: '1px solid #1f1f23',
                  borderRadius: '6px',
                  padding: '12px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    gap: '10px',
                    flexWrap: 'wrap',
                  }}
                >
                  <div>
                    <div style={{ fontSize: '12px', fontWeight: 700, color: '#ffffff' }}>
                      {app.full_name}
                    </div>
                    <div style={{ fontSize: '11px', color: '#a1a1aa', marginTop: '2px' }}>
                      {app.email}
                      {app.phone ? ` · ${app.phone}` : ''}
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span
                      style={{
                        fontSize: '10px',
                        padding: '2px 8px',
                        borderRadius: '4px',
                        border: '1px solid #27272a',
                        backgroundColor: '#111113',
                        color: '#ffffff',
                        fontWeight: 700,
                      }}
                    >
                      {app.status}
                    </span>
                    <span style={{ fontSize: '10px', color: '#71717a' }}>
                      /{app.preferred_slug}
                    </span>
                  </div>
                </div>

                <div style={{ fontSize: '11px', color: '#d4d4d8', lineHeight: 1.5 }}>
                  <div>
                    <strong>Platform:</strong> {app.platform_name} ({app.channel_type || 'OTHER'}) —{' '}
                    <a
                      href={app.platform_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ color: '#93c5fd', textDecoration: 'underline', wordBreak: 'break-all' }}
                    >
                      {app.platform_url}
                    </a>
                  </div>
                  {(app.audience_size || app.location) && (
                    <div style={{ color: '#a1a1aa', marginTop: '2px' }}>
                      {app.audience_size ? `Reach: ${app.audience_size}` : ''}
                      {app.audience_size && app.location ? ' · ' : ''}
                      {app.location ? `Location: ${app.location}` : ''}
                    </div>
                  )}
                  {app.notes && (
                    <div style={{ color: '#a1a1aa', marginTop: '4px' }}>
                      <strong>Notes:</strong> {app.notes}
                    </div>
                  )}
                </div>

                <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                  <input
                    type="text"
                    placeholder="Admin internal note..."
                    value={notesDrafts[app.id] ?? ''}
                    onChange={(e) =>
                      setNotesDrafts((prev) => ({ ...prev, [app.id]: e.target.value }))
                    }
                    style={{
                      flex: 1,
                      backgroundColor: '#09090b',
                      border: '1px solid #27272a',
                      borderRadius: '4px',
                      padding: '6px 10px',
                      color: '#ffffff',
                      fontSize: '11px',
                      fontFamily: 'inherit',
                      outline: 'none',
                    }}
                  />
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleSaveNotes(app.id)}
                    style={{
                      backgroundColor: '#18181b',
                      border: '1px solid #27272a',
                      color: '#ffffff',
                      fontSize: '10px',
                      fontWeight: 700,
                      padding: '6px 10px',
                      borderRadius: '4px',
                      cursor: isBusy ? 'not-allowed' : 'pointer',
                    }}
                  >
                    SAVE NOTE
                  </button>
                </div>

                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '8px',
                    flexWrap: 'wrap',
                    paddingTop: '4px',
                    borderTop: '1px solid #141417',
                  }}
                >
                  <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                    {ACTION_STATUSES.map((st) => (
                      <button
                        key={st}
                        type="button"
                        disabled={isBusy || app.status === st}
                        onClick={() => handleStatusChange(app.id, st)}
                        style={{
                          backgroundColor: app.status === st ? '#27272a' : 'transparent',
                          border: '1px solid #27272a',
                          color: app.status === st ? '#ffffff' : '#a1a1aa',
                          fontSize: '9px',
                          fontWeight: 700,
                          padding: '4px 8px',
                          borderRadius: '4px',
                          cursor: isBusy || app.status === st ? 'default' : 'pointer',
                        }}
                      >
                        {st}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() =>
                      onStartInvite({
                        applicationId: app.id,
                        recipientName: app.full_name,
                        email: app.email,
                        phone: app.phone || '',
                        preferredSlug: app.preferred_slug,
                      })
                    }
                    style={{
                      backgroundColor: '#ffffff',
                      border: '1px solid #ffffff',
                      color: '#000000',
                      fontSize: '10px',
                      fontWeight: 700,
                      padding: '6px 12px',
                      borderRadius: '4px',
                      cursor: isBusy ? 'not-allowed' : 'pointer',
                    }}
                  >
                    SEND INVITE
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default PartnerApplicationsInbox;
