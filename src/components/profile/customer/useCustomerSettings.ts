import { useState } from 'react';
import { supabase } from '@/supabaseClient';
import { FeedbackState, SettingsFieldErrors } from '@/components/profile/profileTypes';
import { deleteCustomerAccount } from '@/components/profile/deleteAccountService';

interface UseCustomerSettingsParams {
  profile: any;
  resetFormFields: () => void;
  fetchUserData: () => Promise<void>;
}

export function useCustomerSettings({
  profile,
  resetFormFields,
  fetchUserData,
}: UseCustomerSettingsParams) {
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [deleteConfirmPassword, setDeleteConfirmPassword] = useState('');
  const [deleteAccountError, setDeleteAccountError] = useState<string | null>(
    null
  );
  const [deletingAccount, setDeletingAccount] = useState(false);

  const [settingsFeedback, setSettingsFeedback] =
    useState<FeedbackState | null>(null);
  const [fieldErrors, setFieldErrors] = useState<SettingsFieldErrors>({});
  const [showConfirm, setShowConfirm] = useState(false);

  const resetSettingsForm = () => {
    setNewName('');
    setNewEmail('');
    setCurrentPassword('');
    setNewPassword('');
    setDeleteConfirmPassword('');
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
    setFieldErrors({});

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
        if (!currentPassword) {
          setFieldErrors({
            password: 'Current password is required to change email.',
          });
          return;
        }

        const { error: authError } = await supabase.auth.signInWithPassword({
          email: profile.email,
          password: currentPassword,
        });

        if (authError) {
          setFieldErrors({
            password: 'Incorrect current password.',
          });
          return;
        }

        const { error } = await supabase.auth.updateUser({
          email: newEmail.trim(),
        });

        if (error) {
          setFieldErrors({
            email: error.message,
          });
          return;
        }

        emailChanged = true;
      }

      if (newPassword) {
        if (!currentPassword) {
          setFieldErrors({
            password: 'Current password is required to change password.',
          });
          return;
        }

        if (newPassword.length < 6) {
          setFieldErrors({
            password: 'New password must be at least 6 characters long.',
          });
          return;
        }

        const { error: authError } = await supabase.auth.signInWithPassword({
          email: profile.email,
          password: currentPassword,
        });

        if (authError) {
          setFieldErrors({
            password: 'Incorrect current password.',
          });
          return;
        }

        const { error: passwordError } = await supabase.auth.updateUser({
          password: newPassword,
        });

        if (passwordError) {
          setFieldErrors({
            password: passwordError.message,
          });
          return;
        }

        passwordChanged = true;
        otherChanges = true;
      }

      setCurrentPassword('');
      setNewPassword('');
      setDeleteConfirmPassword('');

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
    settingsFeedback,
    setSettingsFeedback,
    fieldErrors,
    setFieldErrors,
    showConfirm,
    setShowConfirm,
    resetSettingsForm,
    handleSignOut,
    handleDeleteAccount,
    handleUpdate,
  };
}
