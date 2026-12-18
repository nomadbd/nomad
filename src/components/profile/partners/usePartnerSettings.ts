import { useState, useEffect, useRef, useCallback } from 'react';
import { supabase } from '@/supabaseClient';
import { FeedbackState, SettingsFieldErrors } from '@/components/profile/profileTypes';
import { deleteCustomerAccount } from '@/components/profile/customer/deleteAccountService';

interface UseAffiliatePartnerSettingsParams {
  profile: any;
  isAffiliatePartner: boolean;
  currentSlug: string;
  payoutMethod: string;
  resetFormFields: () => void;
  fetchUserData: () => Promise<void>;
}

function normalizeSlugForCheck(slug: string): string {
  return slug
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9-]/g, '')
    .replace(/-{2,}/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function useAffiliatePartnerSettings({
  profile,
  isAffiliatePartner,
  currentSlug,
  payoutMethod,
  resetFormFields,
  fetchUserData,
}: UseAffiliatePartnerSettingsParams) {
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [deleteConfirmPassword, setDeleteConfirmPassword] = useState('');
  const [deleteAccountError, setDeleteAccountError] = useState<string | null>(
    null
  );
  const [deletingAccount, setDeletingAccount] = useState(false);

  const [newSlug, setNewSlug] = useState('');
  const [newPayoutNumber, setNewPayoutNumber] = useState('');

  const [checkingSlug, setCheckingSlug] = useState(false);
  const [isSlugTaken, setIsSlugTaken] = useState(false);
  const slugCheckSeqRef = useRef(0);

  const [settingsFeedback, setSettingsFeedback] =
    useState<FeedbackState | null>(null);
  const [fieldErrors, setFieldErrors] = useState<SettingsFieldErrors>({});
  const [showConfirm, setShowConfirm] = useState(false);

  const clearFieldError = useCallback(
    (field: 'name' | 'email' | 'slug' | 'payoutNumber' | 'password') => {
      setFieldErrors((prev) => {
        if (!prev[field]) return prev;
        const next = { ...prev };
        delete next[field];
        return next;
      });
    },
    []
  );

  const checkSlugViaRpc = useCallback(
    async (candidateSlug: string): Promise<{ available: boolean; reason?: string }> => {
      const { data, error } = await supabase.rpc('check_partner_slug_available', {
        p_slug: candidateSlug,
        p_invite_token: null,
      });

      if (error) {
        return { available: false, reason: 'ERROR' };
      }

      if (data && data.available === false) {
        return { available: false, reason: data.reason || 'TAKEN' };
      }

      return { available: true };
    },
    []
  );

  useEffect(() => {
    const normalizedCurrent = normalizeSlugForCheck(currentSlug || '');
    const normalizedCandidate = normalizeSlugForCheck(newSlug || '');

    if (!isAffiliatePartner || !profile?.id || !normalizedCandidate) {
      setCheckingSlug(false);
      setIsSlugTaken(false);
      clearFieldError('slug');
      return;
    }

    if (normalizedCandidate === normalizedCurrent) {
      setCheckingSlug(false);
      setIsSlugTaken(false);
      clearFieldError('slug');
      return;
    }

    if (normalizedCandidate.length < 3 || normalizedCandidate.length > 20) {
      setCheckingSlug(false);
      setIsSlugTaken(false);
      return;
    }

    const seq = ++slugCheckSeqRef.current;
    setCheckingSlug(true);

    const timer = window.setTimeout(async () => {
      try {
        const result = await checkSlugViaRpc(normalizedCandidate);
        if (seq !== slugCheckSeqRef.current) return;

        if (!result.available) {
          setIsSlugTaken(true);
          setFieldErrors((prev) => ({
            ...prev,
            slug:
              result.reason === 'RESERVED'
                ? 'This name is reserved by system. Please choose another.'
                : result.reason === 'ERROR'
                  ? 'Unable to verify slug availability right now.'
                  : 'This URL slug is already taken.',
          }));
        } else {
          setIsSlugTaken(false);
          clearFieldError('slug');
        }
      } catch {
        if (seq !== slugCheckSeqRef.current) return;
      } finally {
        if (seq === slugCheckSeqRef.current) {
          setCheckingSlug(false);
        }
      }
    }, 350);

    return () => {
      window.clearTimeout(timer);
    };
  }, [
    newSlug,
    currentSlug,
    isAffiliatePartner,
    profile?.id,
    clearFieldError,
    checkSlugViaRpc,
  ]);

  const resetSettingsForm = () => {
    setNewName('');
    setNewEmail('');
    setCurrentPassword('');
    setNewPassword('');
    setDeleteConfirmPassword('');
    setNewSlug('');
    setNewPayoutNumber('');
    setCheckingSlug(false);
    setIsSlugTaken(false);
    setFieldErrors({});
    resetFormFields();
  };

  const handleSignOut = async () => {
    localStorage.removeItem('currentView');
    localStorage.removeItem('portalMode');

    await supabase.auth.signOut();

    window.location.href = '/';
  };

  const handleDeleteAccount = async () => {
    setDeleteAccountError(null);
    setDeletingAccount(true);

    const { error } = await deleteCustomerAccount(
      profile.email,
      deleteConfirmPassword
    );

    if (error) {
      setDeleteAccountError(error);
      setDeletingAccount(false);
    } else {
      setShowConfirm(false);
    }
  };

  const handleUpdate = async () => {
    setSettingsFeedback(null);
    setFieldErrors((prev) => {
      const next = { ...prev };
      delete next.name;
      delete next.email;
      delete next.payoutNumber;
      delete next.password;
      return next;
    });

    if (checkingSlug || isSlugTaken) {
      setFieldErrors((prev) => ({
        ...prev,
        slug:
          prev.slug ||
          (checkingSlug
            ? 'Checking slug availability...'
            : 'This URL slug is already taken.'),
      }));
      return;
    }

    try {
      let emailChanged = false;
      let otherChanges = false;
      let passwordChanged = false;

      if (newName.trim() && newName !== profile?.name) {
        const { error } = await supabase
          .from('profiles')
          .update({
            name: newName.trim(),
          })
          .eq('id', profile.id);

        if (error) throw error;
        otherChanges = true;
      }

      if (newEmail.trim() && newEmail !== profile?.email) {
        const { error } = await supabase.auth.updateUser({
          email: newEmail.trim(),
        });

        if (error) {
          setFieldErrors((prev) => ({
            ...prev,
            email: error.message,
          }));
          return;
        }

        emailChanged = true;
      }

      if (newPassword) {
        if (!currentPassword) {
          setFieldErrors((prev) => ({
            ...prev,
            password: 'Current password is required to change password.',
          }));
          return;
        }

        if (newPassword.length < 6) {
          setFieldErrors((prev) => ({
            ...prev,
            password: 'New password must be at least 6 characters long.',
          }));
          return;
        }

        const { error: authError } = await supabase.auth.signInWithPassword({
          email: profile.email,
          password: currentPassword,
        });

        if (authError) {
          setFieldErrors((prev) => ({
            ...prev,
            password: 'Incorrect current password.',
          }));
          return;
        }

        const { error: passwordError } = await supabase.auth.updateUser({
          password: newPassword,
        });

        if (passwordError) {
          setFieldErrors((prev) => ({
            ...prev,
            password: passwordError.message,
          }));
          return;
        }

        passwordChanged = true;
        otherChanges = true;
      }

      if (isAffiliatePartner && profile?.id) {
        const updatesToPartner: any = {};

        const getFallbackSlug = (name?: string) => {
          if (!name?.trim()) {
            return '';
          }

          return normalizeSlugForCheck(name);
        };

        const targetSlug = newSlug.trim()
          ? normalizeSlugForCheck(newSlug)
          : !currentSlug
            ? getFallbackSlug(profile?.name)
            : '';

        if (targetSlug && targetSlug !== normalizeSlugForCheck(currentSlug)) {
          const checkResult = await checkSlugViaRpc(targetSlug);

          if (!checkResult.available) {
            setIsSlugTaken(true);
            setFieldErrors((prev) => ({
              ...prev,
              slug:
                checkResult.reason === 'RESERVED'
                  ? 'This name is reserved by system. Please choose another.'
                  : checkResult.reason === 'ERROR'
                    ? 'Unable to verify slug availability right now.'
                    : 'This URL slug is already taken.',
            }));
            return;
          }

          updatesToPartner.assigned_slug = targetSlug;
        }

        if (newPayoutNumber.trim()) {
          updatesToPartner.payout_details = `${payoutMethod}: ${newPayoutNumber.trim()}`;
        }

        if (Object.keys(updatesToPartner).length > 0) {
          const { data: partnerUpdate, error: partnerError } =
            await supabase
              .from('affiliate_partners')
              .update(updatesToPartner)
              .eq('user_id', profile.id)
              .select();

          if (partnerError) {
            if (partnerError.code === '23505') {
              setIsSlugTaken(true);
              setFieldErrors((prev) => ({
                ...prev,
                slug: 'This URL slug is already taken.',
              }));
              return;
            }
            throw partnerError;
          }

          if (!partnerUpdate || partnerUpdate.length === 0) {
            setSettingsFeedback({
              type: 'error',
              text: 'Update failed. Please check database permissions.',
            });
            return;
          }

          otherChanges = true;
        }
      }

      setCurrentPassword('');
      setNewPassword('');
      setDeleteConfirmPassword('');
      setNewSlug('');
      setNewPayoutNumber('');
      setIsSlugTaken(false);
      setFieldErrors({});

      await fetchUserData();

      if (emailChanged) {
        setSettingsFeedback({
          type: 'success',
          text: 'Check your new email inbox to verify the change.',
        });
      } else if (passwordChanged) {
        setSettingsFeedback({
          type: 'success',
          text: 'Password updated successfully.',
        });
      } else if (otherChanges) {
        setSettingsFeedback({
          type: 'success',
          text: 'Settings updated successfully.',
        });
      }
    } catch (error: any) {
      setSettingsFeedback({
        type: 'error',
        text: error?.message || 'Failed to update settings.',
      });
    }
  };

  return {
    newName,
    setNewName,
    newEmail,
    setNewEmail,
    currentPassword,
    setCurrentPassword,
    newPassword,
    setNewPassword,
    deleteConfirmPassword,
    setDeleteConfirmPassword,
    deleteAccountError,
    setDeleteAccountError,
    deletingAccount,
    newSlug,
    setNewSlug,
    newPayoutNumber,
    setNewPayoutNumber,
    checkingSlug,
    isSlugTaken,
    settingsFeedback,
    setSettingsFeedback,
    fieldErrors,
    setFieldErrors,
    clearFieldError,
    showConfirm,
    setShowConfirm,
    resetSettingsForm,
    handleSignOut,
    handleDeleteAccount,
    handleUpdate,
  };
}

export function usePartnerSettings(
  params: Omit<UseAffiliatePartnerSettingsParams, 'isAffiliatePartner'> & {
    isAffiliatePartner?: boolean;
    isPartner?: boolean;
  }
) {
  return useAffiliatePartnerSettings({
    ...params,
    isAffiliatePartner: Boolean(params.isAffiliatePartner ?? params.isPartner),
  });
}
