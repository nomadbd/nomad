import { supabase } from '@/supabaseClient';

export async function deleteCustomerAccount(
  email: string,
  password: string
): Promise<{ error: string | null }> {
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

    const { error } = await supabase.rpc('delete_user');

    if (error) {
      return { error: error.message || 'Could not delete account.' };
    }

    localStorage.removeItem('currentView');
    localStorage.removeItem('portalMode');

    await supabase.auth.signOut();

    window.location.href = '/';

    return { error: null };
  } catch (err: any) {
    return {
      error: err?.message || 'Unexpected error deleting account.',
    };
  }
}
