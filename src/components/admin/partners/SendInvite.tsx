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

  const [previewToken, setPreviewToken] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [shareStatus, setShareStatus] = useState<string | null>(null);

  const commissionInputRef = useRef<HTMLInputElement | null>(null);
  const discountInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;

    setErrorMessage(null);
    setShareStatus(null);
    setPreviewToken(null);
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

  const getAppOrigin = () =>
    typeof window !== 'undefined'
      ? window.location.origin
      : 'https://nomadbd.vercel.app';

  const buildInviteMessage = (inviteUrl: string, days: number) =>
    `NOMAD\nPARTNER INVITATION\n\nHello,\n\nYou have received a private invitation to join the NOMAD Partner Circle.\n\nTo set your profile and choose your storefront slug, open your private link:\n${inviteUrl}\n\nNote: This link will remain active for ${days} days.\n\nWarm regards,\nNOMAD`;

  const handleOpenPreview = () => {
    dismissKeyboard();
    setErrorMessage(null);
    setShareStatus(null);

    try {
      validateInputs();
      const freshToken = generateRandomInviteToken(16);
      setPreviewToken(freshToken);
    } catch (err: any) {
      setErrorMessage(err.message || 'PLEASE CHECK INPUT VALUES');
    }
  };

  const copyTextToClipboard = async (text: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
    return false;
  };

  const handleShareFromPreview = async () => {
    dismissKeyboard();
    setErrorMessage(null);
    setShareStatus(null);
    setIsGenerating(true);

    try {
      validateInputs();

      const days = Number(validityDays);
      const token = previewToken || generateRandomInviteToken(16);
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

      const inviteUrl = `${getAppOrigin()}/invite/${token}`;
      const message = buildInviteMessage(inviteUrl, days);

      if (typeof navigator !== 'undefined' && navigator.share) {
        try {
          await navigator.share({
            title: 'NOMAD | Partner Invitation',
            text: message,
            url: inviteUrl,
          });
          setShareStatus('SHARED');
          notifyInviteDone();
          return;
        } catch (shareErr: any) {
          if (shareErr?.name === 'AbortError') {
            await copyTextToClipboard(message);
            setShareStatus('COPIED');
            notifyInviteDone();
            return;
          }
        }
      }

      await copyTextToClipboard(message);
      setShareStatus('COPIED');
      notifyInviteDone();
    } catch (err: any) {
      console.error('Invite Generation Error:', err);
      setErrorMessage(err.message || 'FAILED TO GENERATE INVITATION LINK');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleKeyDown = (
    e: React.KeyboardEvent<HTMLInputElement>,
    nextAction: 'commission' | 'discount' | 'preview'
  ) => {
    if (e.key !== 'Enter') return;
    e.preventDefault();

    if (nextAction === 'commission') {
      commissionInputRef.current?.focus();
    } else if (nextAction === 'discount') {
      discountInputRef.current?.focus();
    } else {
      handleOpenPreview();
    }
  };

  if (!isOpen) return null;

  const previewDays = Number(validityDays) || 0;
  const previewCommission = Number(commissionRate) || 0;
  const previewDiscount = Number(discountPercent) || 0;
  const previewInviteUrl = previewToken
    ? `${getAppOrigin()}/invite/${previewToken}`
    : '';

  return (
    <section className={styles.inviteSection} aria-label="Partner Invitation">
      <div className={styles.inviteHeader}>
        <h2 className={styles.inviteTitle}>PARTNER INVITATION</h2>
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
            if (previewToken) {
              setPreviewToken(null);
              setShareStatus(null);
            }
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
              if (previewToken) {
                setPreviewToken(null);
                setShareStatus(null);
              }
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
              if (previewToken) {
                setPreviewToken(null);
                setShareStatus(null);
              }
            }}
            onKeyDown={(e) => handleKeyDown(e, 'preview')}
            min="0"
            step="0.01"
            autoComplete="off"
          />
        </div>

        {!previewToken ? (
          <div className={styles.shareActionRow}>
            <div className={styles.shareMeta}>
              <span className={styles.shareLabel}>GENERATE & SHARE LINK</span>
              <span className={styles.shareSubtext}>
                Preview link and terms before sharing
              </span>
            </div>
            <button
              type="button"
              className={styles.shareBtn}
              onClick={handleOpenPreview}
              disabled={isGenerating}
              title="Preview Invitation"
            >
              <ShareIcon size={13} color="currentColor" />
              <span>PREVIEW</span>
            </button>
          </div>
        ) : (
          <div className={styles.previewCard} role="region" aria-label="Invite Preview">
            <div className={styles.previewTopBar}>
              <span className={styles.previewBadge}>PREVIEW</span>
              {shareStatus && <span className={styles.statusTag}>{shareStatus}</span>}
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

            <div className={styles.linkShareRow}>
              <div className={styles.linkTextBox}>{previewInviteUrl}</div>
              <button
                type="button"
                className={styles.iconShareBtn}
                onClick={handleShareFromPreview}
                disabled={isGenerating}
                title="Create & Share Invite Link"
                aria-label="Create and share invite link"
              >
                {isGenerating ? '...' : <ShareIcon size={14} color="currentColor" />}
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};

export default SendInvite;
