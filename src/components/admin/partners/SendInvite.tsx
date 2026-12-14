import React, { useEffect, useState } from 'react';
import { supabase } from '@/supabaseClient';
import { SendIcon, CloseIcon, ShareIcon } from '@/components/icons';
import { InvitePrefillPayload } from './PartnerProfilesInbox';
import styles from './SendInvite.module.css';

interface SendInviteProps {
  isOpen?: boolean;
  prefillData?: InvitePrefillPayload | null;
  onClose?: () => void;
  onInviteSent?: () => void;
  onInviteSuccess?: () => void;
}

type InviteActionType = 'email' | 'whatsapp' | 'share';

const SendInvite: React.FC<SendInviteProps> = ({
  isOpen = true,
  prefillData,
  onClose,
  onInviteSent,
  onInviteSuccess,
}) => {
  const [recipientName, setRecipientName] = useState('');
  const [validityDays, setValidityDays] = useState<number | string>('');
  const [commissionRate, setCommissionRate] = useState<number | string>('');
  const [discountPercent, setDiscountPercent] = useState<number | string>('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');

  const [loadingAction, setLoadingAction] = useState<InviteActionType | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [shareFeedback, setShareFeedback] = useState<string | null>(null);
  const [activeConflict, setActiveConflict] = useState<{
    type: InviteActionType;
    message: string;
  } | null>(null);

  const isFinalAccessInvite = Boolean(prefillData?.isProfileSubmitted);

  useEffect(() => {
    if (!isOpen) return;

    setErrorMessage(null);
    setShareFeedback(null);
    setActiveConflict(null);

    if (prefillData) {
      setRecipientName(prefillData.recipientName || '');
      setEmail(prefillData.email || '');
      setPhone(prefillData.phone || '');
      if (prefillData.commissionRate !== undefined) {
        setCommissionRate(prefillData.commissionRate);
      }
      if (prefillData.discountPercent !== undefined) {
        setDiscountPercent(prefillData.discountPercent);
      }
    } else {
      setRecipientName('');
      setEmail('');
      setPhone('');
      setValidityDays('');
      setCommissionRate('');
      setDiscountPercent('');
    }
  }, [isOpen, prefillData]);

  const notifyInviteDone = () => {
    if (onInviteSent) onInviteSent();
    if (onInviteSuccess) onInviteSuccess();
  };

  const executeInviteSend = async (
    actionType: InviteActionType,
    forceSend: boolean = false
  ) => {
    if (!recipientName.trim()) {
      throw new Error('RECIPIENT NAME IS REQUIRED');
    }

    if (!validityDays || Number(validityDays) <= 0) {
      throw new Error('PLEASE ENTER VALIDITY DAYS');
    }

    if (commissionRate === '' || Number(commissionRate) < 0) {
      throw new Error('PLEASE ENTER COMMISSION RATE');
    }

    if (discountPercent === '' || Number(discountPercent) < 0) {
      throw new Error('PLEASE ENTER DISCOUNT PERCENT');
    }

    const name = recipientName.trim();
    const rawSlug = prefillData?.preferredSlug?.trim() || name;
    const token = rawSlug
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/^-+|-+$/g, '');

    if (!token) {
      throw new Error('PLEASE ENTER A VALID NAME OR SLUG');
    }

    const days = Number(validityDays);
    const trimmedEmail = email.trim().toLowerCase();
    const trimmedPhone = phone.trim();

    if (trimmedEmail) {
      const { data: existingProfile } = await supabase
        .from('profiles')
        .select('email, role')
        .eq('email', trimmedEmail)
        .maybeSingle();

      if (
        existingProfile &&
        String(existingProfile.role || '').toUpperCase() === 'PARTNER'
      ) {
        throw new Error('THIS EMAIL IS ALREADY AN ACTIVE PARTNER!');
      }
    }

    const primaryIdentifier = trimmedEmail || trimmedPhone || token;

    if (!forceSend) {
      const { data: existingRecord } = await supabase
        .from('affiliate_partners')
        .select('id, expires_at, is_active, is_registered')
        .eq('assigned_slug', token)
        .maybeSingle();

      if (existingRecord) {
        if (
          existingRecord.is_registered &&
          existingRecord.id !== prefillData?.partnerId
        ) {
          throw new Error(
            `THE SLUG "/${token}" IS ALREADY CLAIMED BY A REGISTERED PARTNER.`
          );
        }

        const isStillActive =
          existingRecord.expires_at &&
          new Date(existingRecord.expires_at) > new Date();

        if (isStillActive && existingRecord.id !== prefillData?.partnerId) {
          setActiveConflict({
            type: actionType,
            message: `AN ACTIVE INVITE ALREADY EXISTS FOR "/${token.toUpperCase()}". OVERWRITE?`,
          });
          return null;
        }
      }
    }

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + days);

    const nextStatus = isFinalAccessInvite ? 'invite_ready' : 'profile_pending';

    const payload = {
      display_name: name,
      recipient_identifier: primaryIdentifier,
      email: trimmedEmail || null,
      phone: trimmedPhone || null,
      assigned_slug: token,
      token: token,
      commission_rate: Number(commissionRate),
      discount_percent: Number(discountPercent),
      is_registered: false,
      is_active: true,
      status: nextStatus,
      invite_sent_at: new Date().toISOString(),
      expires_at: expiresAt.toISOString(),
    };

    if (prefillData?.partnerId) {
      const { error: updateErr } = await supabase
        .from('affiliate_partners')
        .update(payload)
        .eq('id', prefillData.partnerId);

      if (updateErr) throw updateErr;
    } else {
      const { error: upsertErr } = await supabase
        .from('affiliate_partners')
        .upsert(payload, { onConflict: 'assigned_slug' });

      if (upsertErr) throw upsertErr;
    }

    if (prefillData?.profileRecordId) {
      await supabase
        .from('partner_invite_profiles')
        .update({
          status: 'INVITE_SENT',
          reviewed_at: new Date().toISOString(),
        })
        .eq('id', prefillData.profileRecordId);
    }

    const currentOrigin =
      typeof window !== 'undefined'
        ? window.location.origin
        : 'https://nomadbd.vercel.app';
    const inviteUrl = `${currentOrigin}/${token}`;

    const message = isFinalAccessInvite
      ? `NOMAD\nPARTNER ACCESS APPROVED\n\nDear ${name},\n\nYour partner profile has been confirmed. Your private access link is now active:\n${inviteUrl}\n\nSign in or complete your registration to enter the NOMAD Partner Circle.\nNote: This link will remain active for ${days} days.\n\nWarm regards,\nNOMAD`
      : `NOMAD\nPARTNER INVITATION\n\nDear ${name},\n\nWe would be honored to invite you to join the NOMAD Partner Circle.\n\nTo review the details and submit your partner profile, please access your private link:\n${inviteUrl}\n\nNote: This link will remain active for ${days} days.\n\nWarm regards,\nNOMAD`;

    const targetIdentifier =
      actionType === 'email'
        ? trimmedEmail
        : actionType === 'whatsapp'
        ? trimmedPhone
        : '';

    return { name, token, inviteUrl, message, targetIdentifier };
  };

  const handleSendEmail = async (e?: React.FormEvent, force: boolean = false) => {
    if (e) e.preventDefault();
    if (!email.trim()) {
      setErrorMessage('PLEASE ENTER AN EMAIL ADDRESS');
      return;
    }

    setErrorMessage(null);
    setShareFeedback(null);
    setActiveConflict(null);
    setLoadingAction('email');

    try {
      const result = await executeInviteSend('email', force);
      if (!result) return;

      const { message, targetIdentifier } = result;
      const subject = isFinalAccessInvite
        ? 'NOMAD | Partner Access Approved'
        : 'NOMAD | Partner Invitation';

      window.location.href = `mailto:${targetIdentifier}?subject=${encodeURIComponent(
        subject
      )}&body=${encodeURIComponent(message)}`;

      notifyInviteDone();
      if (onClose) onClose();
    } catch (err: any) {
      console.error('Email Invite Error:', err);
      setErrorMessage(err.message || 'FAILED TO PROCESS EMAIL INVITATION');
    } finally {
      setLoadingAction(null);
    }
  };

  const handleSendWhatsApp = async (
    e?: React.FormEvent,
    force: boolean = false
  ) => {
    if (e) e.preventDefault();
    if (!phone.trim()) {
      setErrorMessage('PLEASE ENTER A PHONE NUMBER');
      return;
    }

    setErrorMessage(null);
    setShareFeedback(null);
    setActiveConflict(null);
    setLoadingAction('whatsapp');

    try {
      const result = await executeInviteSend('whatsapp', force);
      if (!result) return;

      const { message, targetIdentifier } = result;
      const cleanPhone = targetIdentifier.replace(/[^0-9+]/g, '');
      const formattedPhone = cleanPhone.startsWith('0')
        ? `88${cleanPhone}`
        : cleanPhone;

      window.open(
        `https://wa.me/${formattedPhone}?text=${encodeURIComponent(message)}`,
        '_blank'
      );

      notifyInviteDone();
      if (onClose) onClose();
    } catch (err: any) {
      console.error('WhatsApp Invite Error:', err);
      setErrorMessage(err.message || 'FAILED TO PROCESS WHATSAPP INVITATION');
    } finally {
      setLoadingAction(null);
    }
  };

  const handleShareInvite = async (force: boolean = false) => {
    setErrorMessage(null);
    setShareFeedback(null);
    setActiveConflict(null);
    setLoadingAction('share');

    try {
      const result = await executeInviteSend('share', force);
      if (!result) return;

      const { message, inviteUrl } = result;

      if (typeof navigator !== 'undefined' && navigator.share) {
        try {
          await navigator.share({
            title: 'NOMAD | Partner Invitation',
            text: message,
            url: inviteUrl,
          });
          notifyInviteDone();
          if (onClose) onClose();
          return;
        } catch (shareErr: any) {
          if (shareErr?.name === 'AbortError') {
            notifyInviteDone();
            return;
          }
        }
      }

      if (typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(message);
      }

      setShareFeedback(
        `INVITATION MESSAGE & LINK COPIED (${inviteUrl}). READY TO PASTE ANYWHERE.`
      );
      notifyInviteDone();
    } catch (err: any) {
      console.error('Share Invite Error:', err);
      setErrorMessage(err.message || 'FAILED TO GENERATE SHAREABLE INVITATION');
    } finally {
      setLoadingAction(null);
    }
  };

  if (!isOpen) return null;

  return (
    <div className={styles.inviteModalOverlay} onClick={onClose}>
      <div
        className={styles.inviteWrapper}
        onClick={(e) => e.stopPropagation()}
      >
        {onClose && (
          <button
            type="button"
            className={styles.closeModalBtn}
            onClick={onClose}
            title="Close"
          >
            <CloseIcon size={14} color="currentColor" />
          </button>
        )}

        <div className={styles.inviteHeader}>
          <h2 className={styles.inviteTitle}>
            {isFinalAccessInvite
              ? 'FINAL ACCESS INVITATION'
              : 'PARTNER INVITATION'}
          </h2>
        </div>

        {errorMessage && <div className={styles.errorBox}>{errorMessage}</div>}

        {shareFeedback && (
          <div className={styles.shareSuccessBox}>{shareFeedback}</div>
        )}

        {activeConflict && (
          <div className={styles.conflictBox}>
            <span>{activeConflict.message}</span>
            <button
              type="button"
              className={styles.forceSendBtn}
              onClick={() => {
                if (activeConflict.type === 'email')
                  handleSendEmail(undefined, true);
                if (activeConflict.type === 'whatsapp')
                  handleSendWhatsApp(undefined, true);
                if (activeConflict.type === 'share') handleShareInvite(true);
              }}
            >
              <span>OVERWRITE & SEND ANYWAY</span>
              <SendIcon size={11} color="#000000" />
            </button>
          </div>
        )}

        <div className={styles.formGroupContainer}>
          <input
            type="text"
            className={styles.minimalInput}
            placeholder="Recipient Name"
            value={recipientName}
            onChange={(e) => {
              setRecipientName(e.target.value);
              setActiveConflict(null);
            }}
            required
            autoComplete="off"
          />

          <input
            type="number"
            className={styles.minimalInput}
            placeholder="Validity (Days)"
            value={validityDays}
            onChange={(e) => setValidityDays(e.target.value)}
            min="1"
            required
            autoComplete="off"
          />

          <div className={styles.twoColRow}>
            <input
              type="number"
              className={styles.minimalInput}
              placeholder="Commission (%)"
              value={commissionRate}
              onChange={(e) => setCommissionRate(e.target.value)}
              min="0"
              step="0.01"
              required
              autoComplete="off"
            />

            <input
              type="number"
              className={styles.minimalInput}
              placeholder="Discount (%)"
              value={discountPercent}
              onChange={(e) => setDiscountPercent(e.target.value)}
              min="0"
              step="0.01"
              required
              autoComplete="off"
            />
          </div>

          <form
            onSubmit={(e) => handleSendEmail(e, false)}
            className={styles.inputActionRow}
          >
            <input
              type="email"
              className={styles.minimalInput}
              placeholder="Email Address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="off"
            />
            <button
              type="submit"
              className={styles.sendIconBtn}
              title="Send via Email"
              disabled={loadingAction === 'email'}
            >
              {loadingAction === 'email' ? (
                '...'
              ) : (
                <SendIcon size={14} color="currentColor" />
              )}
            </button>
          </form>

          <form
            onSubmit={(e) => handleSendWhatsApp(e, false)}
            className={styles.inputActionRow}
          >
            <input
              type="tel"
              inputMode="tel"
              className={styles.minimalInput}
              placeholder="WhatsApp Number"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              autoComplete="off"
            />
            <button
              type="submit"
              className={styles.sendIconBtn}
              title="Send via WhatsApp"
              disabled={loadingAction === 'whatsapp'}
            >
              {loadingAction === 'whatsapp' ? (
                '...'
              ) : (
                <SendIcon size={14} color="currentColor" />
              )}
            </button>
          </form>

          <div className={styles.shareActionRow}>
            <div className={styles.shareMeta}>
              <span className={styles.shareLabel}>DIRECT SHARE / COPY</span>
              <span className={styles.shareSubtext}>
                Generate link & full invitation message
              </span>
            </div>
            <button
              type="button"
              className={styles.shareBtn}
              onClick={() => handleShareInvite(false)}
              disabled={loadingAction === 'share'}
              title="Share or Copy Invitation"
            >
              {loadingAction === 'share' ? (
                '...'
              ) : (
                <>
                  <ShareIcon size={13} color="currentColor" />
                  <span>SHARE</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SendInvite;
