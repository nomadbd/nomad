import React, { useEffect, useState } from 'react';
import { supabase } from '@/supabaseClient';
import { ShareIcon } from '@/components/icons';
import { generateRandomInviteToken } from '@/utils/inviteToken';
import styles from './SendInvite.module.css';

interface SendInviteProps {
  isOpen?: boolean;
  onClose?: () => void;
  onInviteSent?: () => void;
  onInviteSuccess?: () => void;
}

const SendInvite: React.FC<SendInviteProps> = ({
  isOpen = true,
  onInviteSent,
  onInviteSuccess,
}) => {
  const [validityDays, setValidityDays] = useState<number | string>('');
  const [commissionRate, setCommissionRate] = useState<number | string>('');
  const [discountPercent, setDiscountPercent] = useState<number | string>('');

  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [shareFeedback, setShareFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;

    setErrorMessage(null);
    setShareFeedback(null);
    setValidityDays('');
    setCommissionRate('');
    setDiscountPercent('');
  }, [isOpen]);

  const notifyInviteDone = () => {
    if (onInviteSent) onInviteSent();
    if (onInviteSuccess) onInviteSuccess();
  };

  const createInviteRecord = async () => {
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
    const token = generateRandomInviteToken(16);

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + days);

    const payload = {
      display_name: null,
      recipient_identifier: token,
      email: null,
      phone: null,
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

    const message = `NOMAD\nPARTNER INVITATION\n\nHello,\n\nYou have received a private invitation to join the NOMAD Partner Circle.\n\nTo set your profile and choose your storefront slug, open your private link:\n${inviteUrl}\n\nNote: This link will remain active for ${days} days.\n\nWarm regards,\nNOMAD`;

    return { token, inviteUrl, message };
  };

  const handleGenerateAndShare = async () => {
    setErrorMessage(null);
    setShareFeedback(null);
    setIsGenerating(true);

    try {
      const { inviteUrl, message } = await createInviteRecord();

      if (typeof navigator !== 'undefined' && navigator.share) {
        try {
          await navigator.share({
            title: 'NOMAD | Partner Invitation',
            text: message,
            url: inviteUrl,
          });
          notifyInviteDone();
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
        `PRIVATE INVITE LINK & MESSAGE COPIED (${inviteUrl}). READY TO SHARE.`
      );
      notifyInviteDone();
    } catch (err: any) {
      console.error('Invite Generation Error:', err);
      setErrorMessage(err.message || 'FAILED TO GENERATE INVITATION LINK');
    } finally {
      setIsGenerating(false);
    }
  };

  if (!isOpen) return null;

  return (
    <section className={styles.inviteSection} aria-label="Partner Invitation">
      <div className={styles.inviteHeader}>
        <h2 className={styles.inviteTitle}>PARTNER INVITATION</h2>
      </div>

      {errorMessage && <div className={styles.errorBox}>{errorMessage}</div>}

      {shareFeedback && (
        <div className={styles.shareSuccessBox}>{shareFeedback}</div>
      )}

      <div className={styles.formGroupContainer}>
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
            onClick={handleGenerateAndShare}
            disabled={isGenerating}
            title="Generate & Share Invitation"
          >
            {isGenerating ? (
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
    </section>
  );
};

export default SendInvite;
