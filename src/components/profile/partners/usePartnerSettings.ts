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

type SlugCheckCode =
  | 'AVAILABLE'
  | 'TAKEN'
  | 'RESERVED'
  | 'INVALID_FORMAT'
  | 'ERROR';

function normalizeSlugForCheck(slug: string): string {
  return slug
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9-]/g, '')
    .replace(/-{2,}/g, '-')
    .replace(/^-+|-+$/g, '');
}

function getSlugErrorMessage(code: SlugCheckCode): string {
  switch (code) {
    case 'RESERVED':
      return 'This name is reserved by system. Please choose another.';
    case 'INVALID_FORMAT':
      return 'Slug must be 3-20 characters using letters, numbers, and hyphens.';
    case 'ERROR':
      return 'Unable to verify slug availability right now. Please try again.';
    case 'TAKEN':
    default:
      return 'This URL slug is already taken.';
  }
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
  const [slugCheckError, setSlugCheckError] = useState(false);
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
      if (field === 'slug') {
        setSlugCheckError(false);
      }
    },
    []
  );

  const checkSlugViaRpc = useCallback(
    async (candidateSlug: string): Promise<{ available: boolean; code: SlugCheckCode }> => {
      const { data, error } = await supabase.rpc('check_partner_slug_available', {
        p_slug: candidateSlug,
        p_invite_token: null,
      });

      if (error) {
        return { available: false, code: 'ERROR' };
      }

      if (data && data.available === false) {
        const reason = String(data.reason || 'TAKEN').toUpperCase();
        if (reason === 'RESERVED') return { available: false, code: 'RESERVED' };
        if (reason === 'INVALID_FORMAT') {
          return { available: false, code: 'INVALID_FORMAT' };
        }
        return { available: false, code: 'TAKEN' };
      }

      return { available: true, code: 'AVAILABLE' };
    },
    []
  );

  useEffect(() => {
    const normalizedCurrent = normalizeSlugForCheck(currentSlug || '');
    const normalizedCandidate = normalizeSlugForCheck(newSlug || '');

    if (!isAffiliatePartner || !profile?.id || !normalizedCandidate) {
      setCheckingSlug(false);
      setIsSlugTaken(false);
      setSlugCheckError(false);
      clearFieldError('slug');
      return;
    }

    if (normalizedCandidate === normalizedCurrent) {
      setCheckingSlug(false);
      setIsSlugTaken(false);
      setSlugCheckError(false);
      clearFieldError('slug');
      return;
    }

    if (normalizedCandidate.length < 3 || normalizedCandidate.length > 20) {
      setCheckingSlug(false);
      setIsSlugTaken(false);
      setSlugCheckError(false);
      return;
    }

    const seq = ++slugCheckSeqRef.current;
    setCheckingSlug(true);

    const timer = window.setTimeout(async () => {
      try {
        const result = await checkSlugViaRpc(normalizedCandidate);
        if (seq !== slugCheckSeqRef.current) return;

        if (!result.available) {
          const isError = result.code === 'ERROR';
          setIsSlugTaken(!isError);
          setSlugCheckError(isError);
          setFieldErrors((prev) => ({
            ...prev,
            slug: getSlugErrorMessage(result.code),
          }));
        } else {
          setIsSlugTaken(false);
          setSlugCheckError(false);
          clearFieldError('slug');
        }
      } catch {
        if (seq !== slugCheckSeqRef.current) return;
        setIsSlugTaken(false);
        setSlugCheckError(true);
        setFieldErrors((prev) => ({
          ...prev,
          slug: getSlugErrorMessage('ERROR'),
        }));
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
    setSlugCheckError(false);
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

    if (checkingSlug || isSlugTaken || slugCheckError) {
      setFieldErrors((prev) => ({
        ...prev,
        slug:
          prev.slug ||
          (checkingSlug
            ? 'Checking slug availability...'
            : slugCheckError
              ? getSlugErrorMessage('ERROR')
              : getSlugErrorMessage('TAKEN')),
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
          const { data: rpcRes, error: rpcError } = await supabase.rpc(
            'update_partner_slug',
            { p_slug: targetSlug }
          );

          if (rpcError) {
            if (rpcError.code === '23505') {
              setIsSlugTaken(true);
              setSlugCheckError(false);
              setFieldErrors((prev) => ({
                ...prev,
                slug: getSlugErrorMessage('TAKEN'),
              }));
              return;
            }
            throw rpcError;
          }

          if (!rpcRes?.ok) {
            const code = String(rpcRes?.code || 'ERROR').toUpperCase() as SlugCheckCode;
            if (code === 'TAKEN' || code === 'RESERVED' || code === 'INVALID_FORMAT') {
              setIsSlugTaken(true);
              setSlugCheckError(false);
              setFieldErrors((prev) => ({
                ...prev,
                slug: getSlugErrorMessage(code),
              }));
              return;
            }
            setSlugCheckError(true);
            setSettingsFeedback({
              type: 'error',
              text: 'Unable to update store slug. Please try again.',
            });
            return;
          }

          otherChanges = true;
        }

        if (newPayoutNumber.trim()) {
          const { data: partnerUpdate, error: partnerError } =
            await supabase
              .from('affiliate_partners')
              .update({
                payout_details: `${payoutMethod}: ${newPayoutNumber.trim()}`,
              })
              .eq('user_id', profile.id)
              .select();

          if (partnerError) {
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
      setSlugCheckError(false);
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
    slugCheckError,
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
