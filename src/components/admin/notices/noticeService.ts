import { supabase } from '@/supabaseClient';
import { CreateNoticeInput, NoticeLetterhead, OfficialNotice } from './types';

function buildMemoNumber(prefix: string): string {
  const cleanPrefix =
    (prefix || 'NOT').replace(/[^A-Za-z0-9]/g, '').toUpperCase() || 'NOT';
  const year = new Date().getFullYear();
  const suffix = `${Date.now().toString().slice(-4)}${Math.floor(10 + Math.random() * 89)}`;
  return `${cleanPrefix}-${year}-${suffix}`;
}

export async function fetchLetterheads(): Promise<NoticeLetterhead[]> {
  const { data, error } = await supabase
    .from('notice_letterheads')
    .select('*')
    .eq('is_active', true)
    .order('org_name', { ascending: true });

  if (error) throw error;
  return (data || []) as NoticeLetterhead[];
}

export async function fetchOfficialNotices(filters?: {
  query?: string;
  status?: string;
}): Promise<OfficialNotice[]> {
  let req = supabase
    .from('official_notices')
    .select('*, letterhead:notice_letterheads(*)')
    .order('created_at', { ascending: false });

  if (filters?.status && filters.status !== 'ALL') {
    req = req.eq('status', filters.status);
  }

  const { data, error } = await req;
  if (error) throw error;

  const list = (data || []) as OfficialNotice[];
  const q = (filters?.query || '').trim().toLowerCase();
  if (!q) return list;

  return list.filter(
    (n) =>
      n.memo_no.toLowerCase().includes(q) ||
      n.title.toLowerCase().includes(q) ||
      n.subject.toLowerCase().includes(q) ||
      n.issuer_name.toLowerCase().includes(q)
  );
}

export async function fetchOfficialNoticeByMemoNo(
  memoNo: string
): Promise<OfficialNotice | null> {
  const cleanMemo = memoNo.trim().toUpperCase();
  if (!cleanMemo) return null;

  const { data, error } = await supabase
    .from('official_notices')
    .select('*, letterhead:notice_letterheads(*)')
    .eq('memo_no', cleanMemo)
    .maybeSingle();

  if (error) throw error;
  return (data as OfficialNotice) || null;
}

export async function createDraftNotice(
  input: CreateNoticeInput
): Promise<OfficialNotice> {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  const { data: profile } = await supabase
    .from('profiles')
    .select('name, email, designation')
    .eq('id', user.id)
    .single();

  const letterheads = await fetchLetterheads();
  const selectedLh =
    letterheads.find((l) => l.id === input.letterhead_id) || letterheads[0];
  const memoNo = buildMemoNumber(selectedLh?.memo_prefix || 'NOT');

  const payload: Record<string, unknown> = {
    memo_no: memoNo,
    letterhead_id: selectedLh?.id || null,
    title: input.title.trim(),
    subject: input.subject.trim(),
    body_markdown: input.body_markdown.trim(),
    status: 'DRAFT',
    audience_roles: input.audience_roles,
    effective_from: input.effective_from,
    issued_by: user.id,
    issuer_name: profile?.name || profile?.email || 'Authorized Officer',
    issuer_designation: profile?.designation || null,
  };

  if (input.priority) {
    payload.priority = input.priority;
  }

  const { data, error } = await supabase
    .from('official_notices')
    .insert(payload)
    .select('*, letterhead:notice_letterheads(*)')
    .single();

  if (error) throw error;
  return data as OfficialNotice;
}

export async function publishNotice(noticeId: string): Promise<OfficialNotice> {
  const { data, error } = await supabase.rpc('publish_official_notice', {
    p_notice_id: noticeId,
  });
  if (error) throw error;

  const published = data as OfficialNotice;
  if (published?.letterhead) return published;

  const { data: hydrated, error: fetchErr } = await supabase
    .from('official_notices')
    .select('*, letterhead:notice_letterheads(*)')
    .eq('id', published?.id || noticeId)
    .maybeSingle();

  if (fetchErr) return published;
  return (hydrated as OfficialNotice) || published;
}

export async function recallNotice(noticeId: string): Promise<void> {
  const { error } = await supabase
    .from('official_notices')
    .update({ status: 'RECALLED' })
    .eq('id', noticeId);
  if (error) throw error;
}

export async function acknowledgeNotice(noticeId: string): Promise<void> {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  const { error } = await supabase
    .from('notice_acknowledgements')
    .upsert(
      {
        notice_id: noticeId,
        recipient_profile_id: user.id,
        acknowledged_at: new Date().toISOString(),
      },
      { onConflict: 'notice_id,recipient_profile_id' }
    );
  if (error) throw error;
}

export async function fetchAcknowledgedNoticeIds(
  userId: string
): Promise<string[]> {
  if (!userId) return [];

  const { data, error } = await supabase
    .from('notice_acknowledgements')
    .select('notice_id')
    .eq('recipient_profile_id', userId);

  if (error) throw error;

  return (data || [])
    .map((row) => row.notice_id)
    .filter((id): id is string => Boolean(id));
}
