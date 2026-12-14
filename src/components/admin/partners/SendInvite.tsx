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

const formatCompactInvitePath = (token: string | null): string => {
  if (!token) return '/invite/....';
  const clean = token.trim();
  if (clean.length > 10) {
    return `/invite/${clean.slice(0, 6)}...`;
  }
  return `/invite/${clean}....`;
};

const SendInvite: React.FC<SendInviteProps> = ({
  isOpen = true,
  onInviteSent,
  onInviteSuccess,
}) => {
  const [validityDays, setValidityDays] = useState<number | string>('');
  const [commissionRate, setCommissionRate] = useState<number | string>('');
  const [discountPercent, setDiscountPercent] = useState<number | string>('');

  const [liveToken, setLiveToken] = useState<string>('');
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [shareStatus, setShareStatus] = useState<string | null>(null);

  const commissionInputRef = useRef<HTMLInputElement | null>(null);
  const discountInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;

    setErrorMessage(null);
    setShareStatus(null);
    setLiveToken(generateRandomInviteToken(16));
    setValidityDays('');
    setCommissionRate('');
    setDiscountPercent('');
  }, [isOpen]);

  const dismissKeyboard = () => {
    if (
      typeof document !== 'undefined' &&
      document.activeElement instanceof HTMLElement
    ) {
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

  const copyTextToClipboard = async (text: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
    return false;
  };

  const handleShareInvite = async () => {
    dismissKeyboard();
    setErrorMessage(null);
    setShareStatus(null);

    try {
      validateInputs();
    } catch (err: any) {
      setErrorMessage(err.message || 'PLEASE CHECK INPUT VALUES');
      return;
    }

    setIsGenerating(true);

    try {
      const days = Number(validityDays);
      const token = liveToken || generateRandomInviteToken(16);
      const provisionalSlug = `pending-${token.toLowerCase().slice(0, 10)}`;

      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + days);

      const {
        data: { user },
      } = await supabase.auth.getUser();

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
        created_by: user?.id ?? null,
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
          });
          setLiveToken(generateRandomInviteToken(16));
          setShareStatus('SHARED');
          notifyInviteDone();
          return;
        } catch (shareErr: any) {
          if (shareErr?.name === 'AbortError') {
            await copyTextToClipboard(message);
            setLiveToken(generateRandomInviteToken(16));
            setShareStatus('COPIED');
            notifyInviteDone();
            return;
          }
        }
      }

      await copyTextToClipboard(message);
      setLiveToken(generateRandomInviteToken(16));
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
    nextAction: 'commission' | 'discount' | 'share'
  ) => {
    if (e.key !== 'Enter') return;
    e.preventDefault();

    if (nextAction === 'commission') {
      commissionInputRef.current?.focus();
    } else if (nextAction === 'discount') {
      discountInputRef.current?.focus();
    } else {
      dismissKeyboard();
    }
  };

  if (!isOpen) return null;

  const hasAnyInput =
    String(validityDays).trim() !== '' ||
    String(commissionRate).trim() !== '' ||
    String(discountPercent).trim() !== '';

  const previewValidity =
    Number(validityDays) > 0 ? `${Number(validityDays)}D` : '--';
  const previewCommission =
    commissionRate !== '' && Number(commissionRate) >= 0
      ? `${Number(commissionRate)}%`
      : '--';
  const previewDiscount =
    discountPercent !== '' && Number(discountPercent) >= 0
      ? `${Number(discountPercent)}%`
      : '--';

  const compactLinkDisplay = formatCompactInvitePath(liveToken);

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
            setShareStatus(null);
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
              setShareStatus(null);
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
              setShareStatus(null);
            }}
            onKeyDown={(e) => handleKeyDown(e, 'share')}
            min="0"
            step="0.01"
            autoComplete="off"
          />
        </div>

        {hasAnyInput && (
          <div
            className={styles.previewCard}
            role="region"
            aria-label="Live Invite Preview"
          >
            <div className={styles.previewTopBar}>
              <span className={styles.previewBadge}>PREVIEW</span>
              {shareStatus && (
                <span className={styles.statusTag}>{shareStatus}</span>
              )}
            </div>

            <div className={styles.metricsRow}>
              <div className={styles.metricItem}>
                <span className={styles.metricLabel}>VALIDITY</span>
                <span className={styles.metricValue}>{previewValidity}</span>
              </div>
              <div className={styles.metricItem}>
                <span className={styles.metricLabel}>COMMISSION</span>
                <span className={styles.metricValue}>{previewCommission}</span>
              </div>
              <div className={styles.metricItem}>
                <span className={styles.metricLabel}>DISCOUNT</span>
                <span className={styles.metricValue}>{previewDiscount}</span>
              </div>
            </div>

            <div className={styles.linkShareRow}>
              <span className={styles.compactLinkText}>{compactLinkDisplay}</span>
              <button
                type="button"
                className={styles.iconShareBtn}
                onClick={handleShareInvite}
                disabled={isGenerating}
                title="Generate & Share Invite"
                aria-label="Generate and share invite"
              >
                {isGenerating ? (
                  '...'
                ) : (
                  <ShareIcon size={14} color="currentColor" />
                )}
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};

export default SendInvite;
