import React, { useEffect, useMemo, useState } from 'react';
import { supabase } from '@/supabaseClient';
import {
  InvitePrefillPayload,
  PartnerProfileItem,
  ProfileReviewStatus,
  STATUS_OPTIONS,
} from './partnerProfileInboxTypes';
import { PartnerProfileInboxCard } from './PartnerProfileInboxCard';

export type {
  InvitePrefillPayload,
  PartnerProfileItem,
  ProfileReviewStatus,
};

interface PartnerProfilesInboxProps {
  searchQuery?: string;
  onClose?: () => void;
  onStartInvite: (payload: InvitePrefillPayload) => void;
  lastInvitedProfileId?: string | null;
  onInviteHandled?: () => void;
}

export const PartnerProfilesInbox: React.FC<PartnerProfilesInboxProps> = ({
  searchQuery = '',
  onClose,
  onStartInvite,
  lastInvitedProfileId,
  onInviteHandled,
}) => {
  const [profiles, setProfiles] = useState<PartnerProfileItem[]>([]);
  const [statusFilter, setStatusFilter] = useState<'ALL' | ProfileReviewStatus>('ALL');
  const [loading, setLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [notesDrafts, setNotesDrafts] = useState<Record<string, string>>({});

  const fetchProfiles = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const { data, error } = await supabase
        .from('partner_invite_profiles')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;

      const list = (data || []) as PartnerProfileItem[];
      setProfiles(list);

      const initialNotes: Record<string, string> = {};
      list.forEach((item) => {
        initialNotes[item.id] = item.admin_notes || '';
      });
      setNotesDrafts(initialNotes);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to load partner profiles.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfiles();
  }, []);

  useEffect(() => {
    if (!lastInvitedProfileId) return;

    const markInviteSent = async () => {
      try {
        const nowIso = new Date().toISOString();
        const { error } = await supabase
          .from('partner_invite_profiles')
          .update({
            status: 'INVITE_SENT',
            reviewed_at: nowIso,
          })
          .eq('id', lastInvitedProfileId);

        if (error) throw error;

        setProfiles((prev) =>
          prev.map((item) =>
            item.id === lastInvitedProfileId
              ? { ...item, status: 'INVITE_SENT', reviewed_at: nowIso }
              : item
          )
        );
      } catch (err) {
        console.error('Failed to update profile status to INVITE_SENT:', err);
      } finally {
        if (onInviteHandled) {
          onInviteHandled();
        }
      }
    };

    markInviteSent();
  }, [lastInvitedProfileId, onInviteHandled]);

  const handleStatusChange = async (
    profileId: string,
    nextStatus: ProfileReviewStatus
  ) => {
    setSavingId(profileId);
    setErrorMsg(null);
    try {
      const nowIso = new Date().toISOString();
      const { error } = await supabase
        .from('partner_invite_profiles')
        .update({
          status: nextStatus,
          reviewed_at: nowIso,
        })
        .eq('id', profileId);

      if (error) throw error;

      setProfiles((prev) =>
        prev.map((item) =>
          item.id === profileId
            ? { ...item, status: nextStatus, reviewed_at: nowIso }
            : item
        )
      );
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to update profile status.');
    } finally {
      setSavingId(null);
    }
  };

  const handleSaveNotes = async (profileId: string) => {
    setSavingId(profileId);
    setErrorMsg(null);
    try {
      const noteValue = notesDrafts[profileId] ?? '';
      const nowIso = new Date().toISOString();
      const { error } = await supabase
        .from('partner_invite_profiles')
        .update({
          admin_notes: noteValue.trim() || null,
          reviewed_at: nowIso,
        })
        .eq('id', profileId);

      if (error) throw error;

      setProfiles((prev) =>
        prev.map((item) =>
          item.id === profileId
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

  const filteredProfiles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return profiles.filter((item) => {
      if (statusFilter !== 'ALL' && item.status !== statusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        item.full_name.toLowerCase().includes(q) ||
        item.email.toLowerCase().includes(q) ||
        (item.phone || '').toLowerCase().includes(q) ||
        item.preferred_slug.toLowerCase().includes(q) ||
        (item.platform_name || '').toLowerCase().includes(q)
      );
    });
  }, [profiles, statusFilter, searchQuery]);

  const pendingCount = useMemo(
    () => profiles.filter((p) => p.status === 'PENDING').length,
    [profiles]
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
            INVITED PROFILES INBOX ({profiles.length})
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
            onClick={fetchProfiles}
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
          LOADING INVITED PROFILES...
        </div>
      ) : filteredProfiles.length === 0 ? (
        <div
          style={{
            fontSize: '11px',
            color: '#71717a',
            padding: '20px 0',
            textAlign: 'center',
          }}
        >
          NO SUBMITTED PARTNER PROFILES FOUND.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {filteredProfiles.map((item) => (
            <PartnerProfileInboxCard
              key={item.id}
              item={item}
              noteValue={notesDrafts[item.id] ?? ''}
              isBusy={savingId === item.id}
              onNoteChange={(profileId, value) =>
                setNotesDrafts((prev) => ({
                  ...prev,
                  [profileId]: value,
                }))
              }
              onSaveNotes={handleSaveNotes}
              onStatusChange={handleStatusChange}
              onStartInvite={onStartInvite}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export const PartnerApplicationsInbox = PartnerProfilesInbox;
export default PartnerProfilesInbox;
