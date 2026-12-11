import {
  BannerEditEntry,
  BannerRecord,
  ProfileInfo,
} from '@/components/admin/banners/bannerTypes';

export const parseEditHistory = (raw: unknown): BannerEditEntry[] => {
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

export const getInitials = (name?: string | null): string => {
  if (!name) return '?';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 1).toUpperCase();
  return `${parts[0].slice(0, 1)}${parts[parts.length - 1].slice(0, 1)}`.toUpperCase();
};

export const buildHistoryChain = (
  item: BannerRecord,
  historyList: BannerEditEntry[],
  currentUserId: string | null,
  currentUserEmail: string | null
): BannerEditEntry[] => {
  const bodyText = item.article_body || item.subtitle || '';
  const currentSnapshot: BannerEditEntry = {
    edited_at: item.updated_at || item.created_at || new Date().toISOString(),
    edited_by: item.updated_by || item.created_by || currentUserId || null,
    editor_email: currentUserEmail || null,
    title: item.title || '',
    body: bodyText,
    image_url: item.image_url || null,
    video_url: item.video_url || null,
    cta_text: item.cta_text || '',
    link_url: item.link_url || '',
  };

  return [currentSnapshot, ...historyList.slice().reverse()];
};

export const resolveHistoryEditor = (
  entry: BannerEditEntry,
  item: BannerRecord,
  profilesById: Record<string, ProfileInfo>,
  profilesByEmail: Record<string, ProfileInfo>,
  currentUserId: string | null,
  currentUserEmail: string | null
) => {
  const uid =
    entry.edited_by ||
    entry.editor_id ||
    entry.user_id ||
    entry.performed_by ||
    item.updated_by ||
    item.created_by ||
    currentUserId ||
    '';
  const emailKey = (entry.editor_email || currentUserEmail || '').toLowerCase();

  const profile =
    (uid ? profilesById[uid] : undefined) ||
    (emailKey ? profilesByEmail[emailKey] : undefined);

  const name = entry.editor_name || profile?.name || '—';
  const designation =
    entry.editor_designation || profile?.designation || profile?.role || '—';
  const avatarUrl = entry.editor_avatar || profile?.avatar_url || null;

  return { name, designation, avatarUrl };
};
