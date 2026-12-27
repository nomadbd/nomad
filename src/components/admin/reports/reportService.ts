import { supabase } from '@/supabaseClient';
import type {
  ActorProfile,
  AuthenticityReport,
  EnrichedAuditEntry,
  ReportAuditEntry,
  ReportStatus,
} from './types';

const REPORTS_LIMIT = 150;
const LOGS_LIMIT = 50;

export const fetchAuthenticityReports = async (): Promise<AuthenticityReport[]> => {
  const { data, error } = await supabase
    .from('authenticity_reports')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(REPORTS_LIMIT);

  if (error) throw error;
  return (data || []) as AuthenticityReport[];
};

export const appendReportAuditLog = async (
  entry: Omit<ReportAuditEntry, 'id' | 'created_at'>
): Promise<void> => {
  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    let actorName = user?.user_metadata?.name || user?.email || 'Admin';
    if (user?.email) {
      const { data: profile } = await supabase
        .from('profiles')
        .select('name')
        .eq('email', user.email)
        .maybeSingle();
      if (profile?.name) actorName = profile.name;
    }

    await supabase.from('authenticity_report_logs').insert([
      {
        ...entry,
        actor_email: user?.email || null,
        actor_name: actorName,
      },
    ]);
  } catch {
    // Non-blocking audit failure
  }
};

export const persistReportSeen = async (
  report: AuthenticityReport,
  seenAtIso: string
): Promise<void> => {
  await supabase
    .from('authenticity_reports')
    .update({ is_seen: true, seen_at: seenAtIso })
    .eq('id', report.id);

  await appendReportAuditLog({
    report_id: report.id,
    action: 'SEEN',
    from_status: report.status,
    to_status: report.status,
    note: 'Opened report card',
  });
};

export const persistReportStatus = async (
  report: AuthenticityReport,
  nextStatus: ReportStatus,
  nowIso: string
): Promise<void> => {
  const { error } = await supabase
    .from('authenticity_reports')
    .update({
      status: nextStatus,
      resolved_at: nextStatus === 'RESOLVED' ? nowIso : null,
    })
    .eq('id', report.id);

  if (error) throw error;

  await appendReportAuditLog({
    report_id: report.id,
    action: 'STATUS_CHANGED',
    from_status: report.status,
    to_status: nextStatus,
    note: `Status updated to ${nextStatus}`,
  });
};

export const persistReportNote = async (
  report: AuthenticityReport,
  cleanNote: string
): Promise<void> => {
  const { error } = await supabase
    .from('authenticity_reports')
    .update({ admin_notes: cleanNote })
    .eq('id', report.id);

  if (error) throw error;

  await appendReportAuditLog({
    report_id: report.id,
    action: 'NOTE_UPDATED',
    from_status: report.status,
    to_status: report.status,
    note: cleanNote,
  });
};

const fetchProfilesByEmail = async (
  emails: string[]
): Promise<Record<string, ActorProfile>> => {
  if (!emails.length) return {};
  const map: Record<string, ActorProfile> = {};

  try {
    const { data } = await supabase
      .from('profiles')
      .select('id, email, name, designation, avatar_url')
      .in('email', emails);

    if (Array.isArray(data)) {
      for (const row of data as ActorProfile[]) {
        if (row.email) map[row.email.toLowerCase()] = row;
      }
    }
  } catch {
    // Fallback to audit log metadata
  }

  return map;
};

export const fetchEnrichedReportHistory = async (
  reportId: string
): Promise<EnrichedAuditEntry[]> => {
  const { data, error } = await supabase
    .from('authenticity_report_logs')
    .select('*')
    .eq('report_id', reportId)
    .order('created_at', { ascending: false })
    .limit(LOGS_LIMIT);

  if (error || !Array.isArray(data)) return [];
  const logs = data as ReportAuditEntry[];

  const emails = Array.from(
    new Set(logs.map((l) => l.actor_email).filter(Boolean) as string[])
  );
  const profileMap = await fetchProfilesByEmail(emails);

  return logs.map((item) => {
    const profile = profileMap[(item.actor_email || '').toLowerCase()];
    return {
      ...item,
      actor_name: profile?.name || item.actor_name || item.actor_email || 'Admin',
      actor_designation: profile?.designation || 'Staff',
      actor_avatar_url: profile?.avatar_url || null,
    };
  });
};
