export interface CreatorProfileInfo {
  id: string;
  name: string | null;
  role: string | null;
  designation: string | null;
  avatar_url?: string | null;
}

export interface InviteLinkRecord {
  id: string;
  token: string;
  assigned_slug: string | null;
  commission_rate: number | null;
  discount_percent: number | null;
  is_registered: boolean;
  is_active: boolean;
  status: string | null;
  expires_at: string | null;
  locked_device_id: string | null;
  first_opened_at: string | null;
  claimed_at: string | null;
  blocked_attempts: number;
  last_blocked_at: string | null;
  created_at: string;
  created_by?: string | null;
  creator?: CreatorProfileInfo | null;
}

export function formatCreatedDateTime(iso?: string | null): string {
  if (!iso) return 'UNKNOWN TIME';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'UNKNOWN TIME';
  return d.toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatCreatorNameAndDesignation(creator?: CreatorProfileInfo | null): {
  name: string;
  designation: string;
  avatarUrl: string | null;
} {
  if (!creator) {
    return { name: 'UNKNOWN', designation: 'NO DESIGNATION', avatarUrl: null };
  }
  const name = (creator.name || 'UNNAMED').trim();
  const designation = (creator.designation || creator.role || 'STAFF').trim();
  const avatarUrl = creator.avatar_url?.trim() || null;
  return { name, designation, avatarUrl };
}

export function getInviteUsageLabel(invite: InviteLinkRecord): {
  label: string;
  color: string;
  border: string;
  bg: string;
} {
  const isExpired =
    Boolean(invite.expires_at) &&
    new Date(invite.expires_at as string).getTime() <= Date.now();

  if (invite.status === 'pending_review') {
    return {
      label: 'PENDING REVIEW',
      color: '#fbbf24',
      border: 'rgba(251, 191, 36, 0.35)',
      bg: 'rgba(251, 191, 36, 0.1)',
    };
  }

  if (invite.is_active === false || invite.status === 'blocked') {
    return {
      label: 'BLOCKED',
      color: '#f87171',
      border: 'rgba(248, 113, 113, 0.35)',
      bg: 'rgba(248, 113, 113, 0.1)',
    };
  }

  if (invite.is_registered || invite.status === 'completed') {
    return {
      label: 'USED / COMPLETED',
      color: '#34d399',
      border: 'rgba(52, 211, 153, 0.35)',
      bg: 'rgba(52, 211, 153, 0.1)',
    };
  }

  if (isExpired) {
    return {
      label: 'EXPIRED',
      color: '#fbbf24',
      border: 'rgba(251, 191, 36, 0.35)',
      bg: 'rgba(251, 191, 36, 0.1)',
    };
  }

  if (invite.locked_device_id) {
    return {
      label: 'LOCKED',
      color: '#60a5fa',
      border: 'rgba(96, 165, 250, 0.35)',
      bg: 'rgba(96, 165, 250, 0.1)',
    };
  }

  return {
    label: 'UNUSED',
    color: '#e4e4e7',
    border: 'rgba(255, 255, 255, 0.2)',
    bg: 'rgba(255, 255, 255, 0.06)',
  };
}
