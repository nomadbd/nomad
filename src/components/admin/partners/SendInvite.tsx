import React, { useEffect, useState } from 'react';
import { supabase } from '@/supabaseClient';
import { SendIcon, CloseIcon, ShareIcon } from '@/components/icons';
import { generateRandomInviteToken } from '@/utils/inviteToken';
import styles from './SendInvite.module.css';

interface SendInviteProps {
  isOpen?: boolean;
  onClose?: () => void;
  onInviteSent?: () => void;
  onInviteSuccess?: () => void;
}

type InviteActionType = 'email' | 'whatsapp' | 'share';

const SendInvite: React.FC<SendInviteProps> = ({
  isOpen = true,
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

  const [loadingAction, setLoadingAction] = useState<InviteActionType | null>(
    null
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [shareFeedback, setShareFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;

    setErrorMessage(null);
    setShareFeedback(null);
    setRecipientName('');
    setEmail('');
    setPhone('');
    setValidityDays('');
    setCommissionRate('');
    setDiscountPercent('');
  }, [isOpen]);

  const notifyInviteDone = () => {
    if (onInviteSent) onInviteSent();
    if (onInviteSuccess) onInviteSuccess();
  };

  const executeInviteSend = async (actionType: InviteActionType) => {
    if (!validityDays || Number(validityDays) <= 0) {
      throw new Error('PLEASE ENTER VALIDITY DAYS');
    }

    if (commissionRate === '' || Number(commissionRate) < 0) {
      throw new Error('PLEASE ENTER COMMISSION RATE');
    }

    if (discountPercent === '' || Number(discountPercent) < 0) {
      throw new Error('PLEASE ENTER DISCOUNT PERCENT');
    }

    const days = Number(validityDays);
    const cleanName = recipientName.trim() || null;
    const trimmedEmail = email.trim().toLowerCase() || null;
    const trimmedPhone = phone.trim() || null;
    const token = generateRandomInviteToken(16);

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + days);

    const payload = {
      display_name: cleanName,
      recipient_identifier: trimmedEmail || trimmedPhone || token,
      email: trimmedEmail,
      phone: trimmedPhone,
      assigned_slug: null,
      token,
      commission_rate: Number(commissionRate),
      discount_percent: Number(discountPercent),
      is_registered: false,
      is_active: true,
      status: 'profile_pending',
      invite_sent_at: new Date().toISOString(),
      expires_at: expiresAt.toISOString(),
    };

    const { error: insertErr } = await supabase
      .from('affiliate_partners')
      .insert(payload);

    if (insertErr) throw insertErr;

    const currentOrigin =
      typeof window !== 'undefined'
        ? window.location.origin
        : 'https://nomadbd.vercel.app';
    const inviteUrl = `${currentOrigin}/invite/${token}`;

    const greeting = cleanName ? `Dear ${cleanName},` : 'Hello,';
    const message = `NOMAD\nPARTNER INVITATION\n\n${greeting}\n\nYou have received a private invitation to join the NOMAD Partner Circle.\n\nTo set your profile and choose your storefront slug, open your private link:\n${inviteUrl}\n\nNote: This link will remain active for ${days} days.\n\nWarm regards,\nNOMAD`;

    const targetIdentifier =
      actionType === 'email'
        ? trimmedEmail || ''
        : actionType === 'whatsapp'
        ? trimmedPhone || ''
        : '';

    return { token, inviteUrl, message, targetIdentifier };
  };

  const handleSendEmail = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!email.trim()) {
      setErrorMessage('PLEASE ENTER AN EMAIL ADDRESS TO SEND VIA EMAIL');
      return;
    }

    setErrorMessage(null);
    setShareFeedback(null);
    setLoadingAction('email');

    try {
      const result = await executeInviteSend('email');
      if (!result) return;

      const { message, targetIdentifier } = result;
      const subject = 'NOMAD | Partner Invitation';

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

  const handleSendWhatsApp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!phone.trim()) {
      setErrorMessage('PLEASE ENTER A WHATSAPP NUMBER TO SEND VIA WHATSAPP');
      return;
    }

    setErrorMessage(null);
    setShareFeedback(null);
    setLoadingAction('whatsapp');

    try {
      const result = await executeInviteSend('whatsapp');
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

  const handleShareInvite = async () => {
    setErrorMessage(null);
    setShareFeedback(null);
    setLoadingAction('share');

    try {
      const result = await executeInviteSend('share');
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
        `PRIVATE INVITE LINK & MESSAGE COPIED (${inviteUrl}). READY TO SHARE ANYWHERE.`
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
          <h2 className={styles.inviteTitle}>PARTNER INVITATION</h2>
        </div>

        {errorMessage && <div className={styles.errorBox}>{errorMessage}</div>}

        {shareFeedback && (
          <div className={styles.shareSuccessBox}>{shareFeedback}</div>
        )}

        <div className={styles.formGroupContainer}>
          <input
            type="text"
            className={styles.minimalInput}
            placeholder="Optional Label / Name (Leave blank for anonymous link)"
            value={recipientName}
            onChange={(e) => setRecipientName(e.target.value)}
            autoComplete="off"
          />

          <input
            type="number"
            className={styles.minimalInput}
            placeholder="Validity (Days) *"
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
              placeholder="Commission (%) *"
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
              placeholder="Discount (%) *"
              value={discountPercent}
              onChange={(e) => setDiscountPercent(e.target.value)}
              min="0"
              step="0.01"
              required
              autoComplete="off"
            />
          </div>

          <form onSubmit={handleSendEmail} className={styles.inputActionRow}>
            <input
              type="email"
              className={styles.minimalInput}
              placeholder="Optional Email (Only if sending via mail app)"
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

          <form onSubmit={handleSendWhatsApp} className={styles.inputActionRow}>
            <input
              type="tel"
              inputMode="tel"
              className={styles.minimalInput}
              placeholder="Optional WhatsApp (Only if sending via WhatsApp)"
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
              <span className={styles.shareLabel}>GENERATE & SHARE LINK</span>
              <span className={styles.shareSubtext}>
                Creates random private link & copies invite message
              </span>
            </div>
            <button
              type="button"
              className={styles.shareBtn}
              onClick={handleShareInvite}
              disabled={loadingAction === 'share'}
              title="Generate & Share Invitation"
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
