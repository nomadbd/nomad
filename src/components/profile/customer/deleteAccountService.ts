import { supabase } from '@/supabaseClient';

export interface DeleteAccountResult {
  error: string | null;
  mode?: 'partner_review' | 'deleted';
  status?: string;
}

export async function deleteCustomerAccount(
  email: string,
  password: string,
  reason?: string
): Promise<DeleteAccountResult> {
  if (!password) {
    return { error: 'Password is required to delete account.' };
  }

  try {
    const { error: authError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (authError) {
      return { error: 'Incorrect password. Account deletion failed.' };
    }

    const { data, error } = await supabase.rpc('request_account_deletion', {
      reason: reason || 'User requested account deletion',
    });

    if (error) {
      return { error: error.message || 'Could not delete account.' };
    }

    const mode = data?.mode as 'partner_review' | 'deleted' | undefined;
    const status = data?.status as string | undefined;

    localStorage.removeItem('currentView');
    localStorage.removeItem('portalMode');

    if (mode === 'partner_review' && typeof sessionStorage !== 'undefined') {
      sessionStorage.setItem('deletion_notice', 'pending_review');
    }

    await supabase.auth.signOut();

    window.location.href = '/';

    return { error: null, mode, status };
  } catch (err: any) {
    return {
      error: err?.message || 'Unexpected error deleting account.',
    };
  }
}
