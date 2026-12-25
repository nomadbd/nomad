import { supabase } from '@/supabaseClient';
import type { NotificationUserProfile } from './RecipientPickerModal';

export type CategoryType = 'INFO' | 'PROMO' | 'SYSTEM' | 'ALERT';

export function resolveTargetAudience(
  allUsers: NotificationUserProfile[],
  selectedUserIds: string[],
  roleFilter: string
): string {
  const totalUsers = allUsers.length;
  const totalPartners = allUsers.filter(
    (u) => (u.role || '').toUpperCase() === 'PARTNER'
  ).length;
  const totalCustomers = allUsers.filter(
    (u) => (u.role || '').toUpperCase() === 'CUSTOMER'
  ).length;
  const totalInternal = allUsers.filter((u) =>
    ['ADMIN', 'MANAGER', 'STAFF'].includes((u.role || '').toUpperCase())
  ).length;

  if (totalUsers > 0 && selectedUserIds.length === totalUsers) {
    return 'ALL';
  }
  if (roleFilter === 'PARTNER' && selectedUserIds.length === totalPartners && totalPartners > 0) {
    return 'PARTNER';
  }
  if (roleFilter === 'CUSTOMER' && selectedUserIds.length === totalCustomers && totalCustomers > 0) {
    return 'CUSTOMER';
  }
  if (roleFilter === 'INTERNAL' && selectedUserIds.length === totalInternal && totalInternal > 0) {
    return 'INTERNAL';
  }
  return 'SPECIFIC';
}

export async function dispatchNotificationRecord(params: {
  title: string;
  message: string;
  type: CategoryType;
  link?: string | null;
  recipientUserIds: string[];
  targetAudience: string;
  sendPush: boolean;
}): Promise<{ pushFailed: boolean }> {
  const {
    data: { user: currentUser },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !currentUser) {
    throw new Error('AUTHENTICATION FAILED');
  }

  const rawLink = (params.link || '').trim();
  const safePushUrl =
    rawLink && (rawLink.startsWith('/') || rawLink.startsWith('https://'))
      ? rawLink
      : '/notifications';

  const { data: notification, error: notifError } = await supabase
    .from('notifications')
    .insert([
      {
        title: params.title.trim(),
        message: params.message.trim(),
        type: params.type,
        link: rawLink || null,
        target_audience: params.targetAudience,
        created_by: currentUser.id,
      },
    ])
    .select()
    .single();

  if (notifError) throw notifError;

  const recipientData = params.recipientUserIds.map((userId) => ({
    notification_id: notification.id,
    user_id: userId,
    is_read: false,
  }));

  const { error: recipientError } = await supabase
    .from('notification_recipients')
    .insert(recipientData);

  if (recipientError) throw recipientError;

  if (params.sendPush) {
    const { error: pushError } = await supabase.functions.invoke('send-push', {
      body: {
        notification_id: notification.id,
        title: params.title.trim(),
        body: params.message.trim(),
        url: safePushUrl,
        type: params.type,
        user_ids: params.recipientUserIds,
      },
    });

    if (pushError) {
      console.error('Push dispatch error:', pushError);
      return { pushFailed: true };
    }
  }

  return { pushFailed: false };
}
