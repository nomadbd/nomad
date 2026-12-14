import React, { useEffect, useRef, useState } from 'react';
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

  const [isConfirming, setIsConfirming] = useState<boolean>(false);
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [generatedInviteUrl, setGeneratedInviteUrl] = useState<string | null>(null);
  const [generatedMessage, setGeneratedMessage] = useState<string | null>(null);
  const [copiedNotice, setCopiedNotice] = useState<string | null>(null);

  const commissionInputRef = useRef<HTMLInputElement | null>(null);
  const discountInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;

    setErrorMessage(null);
    setGeneratedInviteUrl(null);
    setGeneratedMessage(null);
    setCopiedNotice(null);
    setIsConfirming(false);
    setValidityDays('');
    setCommissionRate('');
    setDiscountPercent('');
  }, [isOpen]);

  const dismissKeyboard = () => {
    if (typeof document !== 'undefined' && document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
  };

  const notifyInviteDone = () => {
    if (onInviteSent) onInviteSent();
    if (onInviteSuccess) onInviteSuccess();
  };

  const validateInputs = () => {
    if (!validityDays || Number(validityDays) <= 0) {
      throw new Error('PLEASE ENTER VALIDITY DAYS');
    }

    if (commissionRate === '' || Number(commissionRate) < 0) {
      throw new Error('PLEASE ENTER COMMISSION RATE');
    }

    if (discountPercent === '' || Number(discountPercent) < 0) {
      throw new Error('PLEASE ENTER DISCOUNT PERCENT');
    }
  };

  const handleRequestConfirmation = () => {
    dismissKeyboard();
    setErrorMessage(null);
    setCopiedNotice(null);

    try {
      validateInputs();
      setIsConfirming(true);
    } catch (err: any) {
      setErrorMessage(err.message || 'PLEASE CHECK INPUT VALUES');
    }
  };

  const handleCancelConfirmation = () => {
    if (isGenerating) return;
    setIsConfirming(false);
    setErrorMessage(null);
  };

  const createInviteRecord = async () => {
    validateInputs();

    const days = Number(validityDays);
    const token = generateRandomInviteToken(16);
    const provisionalSlug = `pending-${token.toLowerCase().slice(0, 10)}`;

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + days);

    const payload = {
      display_name: null,
      recipient_identifier: token,
      email: null,
      phone: null,
      assigned_slug: provisionalSlug,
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

  const copyTextToClipboard = async (text: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
    return false;
  };

  const handleConfirmedShare = async () => {
    dismissKeyboard();
    setErrorMessage(null);
    setCopiedNotice(null);
    setIsGenerating(true);

    try {
      const { inviteUrl, message } = await createInviteRecord();
      setIsConfirming(false);
      setGeneratedInviteUrl(inviteUrl);
      setGeneratedMessage(message);

      if (typeof navigator !== 'undefined' && navigator.share) {
        try {
          await navigator.share({
            title: 'NOMAD | Partner Invitation',
            text: message,
            url: inviteUrl,
          });
          setCopiedNotice('INVITATION SHARED & READY.');
          notifyInviteDone();
          return;
        } catch (shareErr: any) {
          if (shareErr?.name === 'AbortError') {
            await copyTextToClipboard(message);
            setCopiedNotice('LINK & INVITE MESSAGE COPIED TO CLIPBOARD.');
            notifyInviteDone();
            return;
          }
        }
      }

      await copyTextToClipboard(message);
      setCopiedNotice('LINK & INVITE MESSAGE COPIED TO CLIPBOARD.');
      notifyInviteDone();
    } catch (err: any) {
      console.error('Invite Generation Error:', err);
      setIsConfirming(false);
      setErrorMessage(err.message || 'FAILED TO GENERATE INVITATION LINK');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleCopyAgain = async () => {
    if (!generatedMessage) return;
    try {
      await copyTextToClipboard(generatedMessage);
      setCopiedNotice('COPIED AGAIN TO CLIPBOARD.');
    } catch {
      setCopiedNotice('PLEASE COPY THE LINK BELOW MANUALLY.');
    }
  };

  const handleResetForNewInvite = () => {
    setGeneratedInviteUrl(null);
    setGeneratedMessage(null);
    setCopiedNotice(null);
    setErrorMessage(null);
    setIsConfirming(false);
    setValidityDays('');
    setCommissionRate('');
    setDiscountPercent('');
  };

  const handleKeyDown = (
    e: React.KeyboardEvent<HTMLInputElement>,
    nextAction: 'commission' | 'discount' | 'confirm'
  ) => {
    if (e.key !== 'Enter') return;
    e.preventDefault();

    if (nextAction === 'commission') {
      commissionInputRef.current?.focus();
    } else if (nextAction === 'discount') {
      discountInputRef.current?.focus();
    } else {
      handleRequestConfirmation();
    }
  };

  if (!isOpen) return null;

  const previewDays = Number(validityDays) || 0;
  const previewCommission = Number(commissionRate) || 0;
  const previewDiscount = Number(discountPercent) || 0;
  const appOrigin =
    typeof window !== 'undefined'
      ? window.location.origin
      : 'https://nomadbd.vercel.app';

  return (
    <section className={styles.inviteSection} aria-label="Partner Invitation">
      <div className={styles.inviteHeader}>
        <h2 className={styles.inviteTitle}>PARTNER INVITATION</h2>
        <span className={styles.statusPill}>PROFILE PENDING</span>
      </div>

      {errorMessage && <div className={styles.errorBox}>{errorMessage}</div>}

      <div className={styles.formGroupContainer}>
        <input
          type="number"
          inputMode="numeric"
          enterKeyHint="next"
          className={styles.minimalInput}
          placeholder="Validity (Days)"
          value={validityDays}
          onChange={(e) => {
            setValidityDays(e.target.value);
            if (isConfirming) setIsConfirming(false);
          }}
          onKeyDown={(e) => handleKeyDown(e, 'commission')}
          min="1"
          autoComplete="off"
        />

        <div className={styles.twoColRow}>
          <input
            ref={commissionInputRef}
            type="number"
            inputMode="decimal"
            enterKeyHint="next"
            className={styles.minimalInput}
            placeholder="Commission (%)"
            value={commissionRate}
            onChange={(e) => {
              setCommissionRate(e.target.value);
              if (isConfirming) setIsConfirming(false);
            }}
            onKeyDown={(e) => handleKeyDown(e, 'discount')}
            min="0"
            step="0.01"
            autoComplete="off"
          />

          <input
            ref={discountInputRef}
            type="number"
            inputMode="decimal"
            enterKeyHint="done"
            className={styles.minimalInput}
            placeholder="Discount (%)"
            value={discountPercent}
            onChange={(e) => {
              setDiscountPercent(e.target.value);
              if (isConfirming) setIsConfirming(false);
            }}
            onKeyDown={(e) => handleKeyDown(e, 'confirm')}
            min="0"
            step="0.01"
            autoComplete="off"
          />
        </div>

        {!isConfirming ? (
          <div className={styles.shareActionRow}>
            <div className={styles.shareMeta}>
              <span className={styles.shareLabel}>GENERATE & SHARE LINK</span>
              <span className={styles.shareSubtext}>
                Preview terms before creating a private partner link
              </span>
            </div>
            <button
              type="button"
              className={styles.shareBtn}
              onClick={handleRequestConfirmation}
              disabled={isGenerating}
              title="Preview & Share Invitation"
            >
              <ShareIcon size={13} color="currentColor" />
              <span>PREVIEW</span>
            </button>
          </div>
        ) : (
          <div className={styles.previewCard} role="region" aria-label="Invite Preview">
            <div className={styles.previewTopBar}>
              <span className={styles.previewBadge}>INVITE PREVIEW</span>
              <span className={styles.previewHint}>REVIEW BEFORE SENDING</span>
            </div>

            <div className={styles.metricsGrid}>
              <div className={styles.metricItem}>
                <span className={styles.metricLabel}>VALIDITY</span>
                <span className={styles.metricValue}>{previewDays} DAYS</span>
              </div>
              <div className={styles.metricItem}>
                <span className={styles.metricLabel}>COMMISSION</span>
                <span className={styles.metricValue}>{previewCommission}%</span>
              </div>
              <div className={styles.metricItem}>
                <span className={styles.metricLabel}>DISCOUNT</span>
                <span className={styles.metricValue}>{previewDiscount}%</span>
              </div>
            </div>

            <div className={styles.messageBox}>
              <div className={styles.messageLine}>NOMAD · PARTNER INVITATION</div>
              <div className={styles.messageLine}>
                Private onboarding link active for {previewDays} days.
              </div>
              <div className={styles.messageLinkPreview}>
                {appOrigin}/invite/&lt;token&gt;
              </div>
            </div>

            <div className={styles.confirmActions}>
              <button
                type="button"
                className={styles.cancelBtn}
                onClick={handleCancelConfirmation}
                disabled={isGenerating}
              >
                CANCEL
              </button>
              <button
                type="button"
                className={styles.confirmBtn}
                onClick={handleConfirmedShare}
                disabled={isGenerating}
              >
                {isGenerating ? 'CREATING...' : 'CONFIRM & SHARE'}
              </button>
            </div>
          </div>
        )}

        {generatedInviteUrl && (
          <div className={styles.generatedCard} role="status">
            <div className={styles.generatedHeader}>
              <span className={styles.generatedTitle}>INVITE LINK READY</span>
              {copiedNotice && (
                <span className={styles.copiedTag}>{copiedNotice}</span>
              )}
            </div>

            <div className={styles.urlBox}>{generatedInviteUrl}</div>

            <div className={styles.generatedActions}>
              <button
                type="button"
                className={styles.secondaryActionBtn}
                onClick={handleCopyAgain}
              >
                COPY INVITE
              </button>
              <button
                type="button"
                className={styles.primaryActionBtn}
                onClick={handleResetForNewInvite}
              >
                NEW INVITE
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};

export default SendInvite;
