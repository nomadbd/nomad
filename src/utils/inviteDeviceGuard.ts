import { supabase } from '@/supabaseClient';

const DEVICE_STORAGE_KEY = 'nomad_invite_device_id';

export type InviteBlockReason =
  | 'INVALID_INVITE'
  | 'BLOCKED_BY_ADMIN'
  | 'EXPIRED'
  | 'ALREADY_USED'
  | 'OTHER_DEVICE_BLOCKED'
  | 'DEVICE_LOCK_CONFLICT';

export interface InviteGuardResult {
  allowed: boolean;
  reason?: InviteBlockReason;
  deviceId: string;
  invite: any | null;
}

export function getOrCreateInviteDeviceId(): string {
  if (typeof window === 'undefined') return 'server-device';

  let deviceId = window.localStorage.getItem(DEVICE_STORAGE_KEY);
  if (!deviceId) {
    deviceId =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `dev_${Date.now()}_${Math.random().toString(36).slice(2, 12)}`;
    window.localStorage.setItem(DEVICE_STORAGE_KEY, deviceId);
  }
  return deviceId;
}

export async function verifyAndLockInviteDevice(
  token: string
): Promise<InviteGuardResult> {
  const deviceId = getOrCreateInviteDeviceId();
  const cleanToken = (token || '').trim();

  if (!cleanToken) {
    return {
      allowed: false,
      reason: 'INVALID_INVITE',
      deviceId,
      invite: null,
    };
  }

  const { data: invite, error } = await supabase
    .from('affiliate_partners')
    .select('*')
    .eq('token', cleanToken)
    .maybeSingle();

  if (error || !invite) {
    return {
      allowed: false,
      reason: 'INVALID_INVITE',
      deviceId,
      invite: null,
    };
  }

  if (invite.is_active === false || invite.status === 'blocked') {
    return {
      allowed: false,
      reason: 'BLOCKED_BY_ADMIN',
      deviceId,
      invite,
    };
  }

  if (invite.expires_at && new Date(invite.expires_at).getTime() <= Date.now()) {
    return {
      allowed: false,
      reason: 'EXPIRED',
      deviceId,
      invite,
    };
  }

  if (invite.is_registered === true || invite.status === 'completed') {
    return {
      allowed: false,
      reason: 'ALREADY_USED',
      deviceId,
      invite,
    };
  }

  // প্রথমবার ওপেন হলেই ডিভাইসে লক করে দেওয়া (তথ্য ইনপুট দিক বা না দিক)
  if (!invite.locked_device_id) {
    const nowIso = new Date().toISOString();
    const { data: lockedRow, error: lockErr } = await supabase
      .from('affiliate_partners')
      .update({
        locked_device_id: deviceId,
        first_opened_at: invite.first_opened_at || nowIso,
        status: invite.status === 'profile_pending' ? 'claimed' : invite.status || 'claimed',
      })
      .eq('id', invite.id)
      .is('locked_device_id', null)
      .select('*')
      .maybeSingle();

    if (lockErr || !lockedRow) {
      // অন্য কেউ ঠিক ওই মুহূর্তে লক করে ফেলেছে কি না তা আবার চেক করা
      const { data: latestRow } = await supabase
        .from('affiliate_partners')
        .select('*')
        .eq('id', invite.id)
        .maybeSingle();

      if (latestRow?.locked_device_id && latestRow.locked_device_id !== deviceId) {
        await recordBlockedAttempt(latestRow);
        return {
          allowed: false,
          reason: 'OTHER_DEVICE_BLOCKED',
          deviceId,
          invite: latestRow,
        };
      }

      return {
        allowed: false,
        reason: 'DEVICE_LOCK_CONFLICT',
        deviceId,
        invite: latestRow || invite,
      };
    }

    return {
      allowed: true,
      deviceId,
      invite: lockedRow,
    };
  }

  // ইতিমধ্যেই অন্য ডিভাইসে লক করা থাকলে ব্লক
  if (invite.locked_device_id !== deviceId) {
    await recordBlockedAttempt(invite);
    return {
      allowed: false,
      reason: 'OTHER_DEVICE_BLOCKED',
      deviceId,
      invite,
    };
  }

  // একই ডিভাইস থেকে অনবোর্ডিং চালিয়ে যাওয়ার অনুমতি
  return {
    allowed: true,
    deviceId,
    invite,
  };
}

async function recordBlockedAttempt(invite: any) {
  const nextAttempts = Number(invite.blocked_attempts || 0) + 1;
  await supabase
    .from('affiliate_partners')
    .update({
      blocked_attempts: nextAttempts,
      last_blocked_at: new Date().toISOString(),
    })
    .eq('id', invite.id);
}

export async function markInviteCompleted(inviteId: string | number) {
  const nowIso = new Date().toISOString();
  const { data, error } = await supabase
    .from('affiliate_partners')
    .update({
      is_registered: true,
      status: 'completed',
      claimed_at: nowIso,
    })
    .eq('id', inviteId)
    .select('*')
    .maybeSingle();

  if (error) throw error;
  return data;
}
