import React, { useEffect, useRef, useState } from 'react';
import { supabase } from '@/supabaseClient';
import { isReservedSlug, normalizeSlug } from '@/reservedSlugs';
import styles from './PartnerProfileForm.module.css';
import onboardingStyles from './PartnerOnboarding.module.css';

export interface PartnerProfileSubmitPayload {
  preferredSlug: string;
  fullName: string;
  email: string;
  phone?: string | null;
}

export interface PartnerProfileFormProps {
  inviteData: {
    id?: string | number;
    token: string;
    assigned_slug?: string | null;
    commission_rate?: number | null;
    discount_percent?: number | null;
  };
  onSubmitted?: (payload: PartnerProfileSubmitPayload) => void;
}

type SlugCheckResult =
  | { available: true; code: 'AVAILABLE'; message: null }
  | {
      available: false;
      code: 'TAKEN' | 'RESERVED' | 'INVALID_FORMAT' | 'ERROR';
      message: string;
    };

const SLUG_MIN_LENGTH = 3;
const SLUG_MAX_LENGTH = 20;

function toFormSlug(raw: string): string {
  const cleaned = normalizeSlug(raw);
  return cleaned.replace(/^-+|-+$/g, '').replace(/-{2,}/g, '-');
}

function getSlugMessage(
  code: 'TAKEN' | 'RESERVED' | 'INVALID_FORMAT' | 'ERROR'
): string {
  switch (code) {
    case 'RESERVED':
      return 'This store slug is reserved. Please choose another.';
    case 'INVALID_FORMAT':
      return `Store slug must be ${SLUG_MIN_LENGTH}-${SLUG_MAX_LENGTH} characters using letters, numbers, and hyphens.`;
    case 'ERROR':
      return 'Unable to verify slug availability right now. Please try again.';
    case 'TAKEN':
    default:
      return 'This store slug is already taken. Please try another.';
  }
}

export default function PartnerProfileForm({
  inviteData,
  onSubmitted,
}: PartnerProfileFormProps) {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [preferredSlug, setPreferredSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [guidelinesAccepted, setGuidelinesAccepted] = useState(false);
  const [showGuidelines, setShowGuidelines] = useState(false);

  const [checkingSlug, setCheckingSlug] = useState(false);
  const [slugTaken, setSlugTaken] = useState(false);
  const [slugCheckError, setSlugCheckError] = useState(false);
  const [slugStatusMessage, setSlugStatusMessage] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const slugCheckSeqRef = useRef(0);

  const activeSlug = toFormSlug(
    preferredSlug || (!slugTouched ? fullName : '')
  );

  const origin =
    typeof window !== 'undefined'
      ? window.location.origin
      : 'https://nomadbd.vercel.app';
  const storePreviewUrl = `${origin}/${activeSlug || 'your-store'}`;

  const verifySlugAvailability = async (
    slugToCheck: string,
    seq?: number
  ): Promise<SlugCheckResult> => {
    const clean = toFormSlug(slugToCheck);
    const isCurrent = () => seq === undefined || seq === slugCheckSeqRef.current;

    if (clean.length < SLUG_MIN_LENGTH) {
      const result: SlugCheckResult = {
        available: false,
        code: 'INVALID_FORMAT',
        message: `Store slug must be at least ${SLUG_MIN_LENGTH} characters long.`,
      };
      if (isCurrent()) {
        setSlugTaken(true);
        setSlugCheckError(false);
        setSlugStatusMessage(result.message);
      }
      return result;
    }

    if (clean.length > SLUG_MAX_LENGTH) {
      const result: SlugCheckResult = {
        available: false,
        code: 'INVALID_FORMAT',
        message: `Store slug must be ${SLUG_MAX_LENGTH} characters or fewer.`,
      };
      if (isCurrent()) {
        setSlugTaken(true);
        setSlugCheckError(false);
        setSlugStatusMessage(result.message);
      }
      return result;
    }

    if (isReservedSlug(clean)) {
      const result: SlugCheckResult = {
        available: false,
        code: 'RESERVED',
        message: 'This store slug is reserved or invalid. Please choose another.',
      };
      if (isCurrent()) {
        setSlugTaken(true);
        setSlugCheckError(false);
        setSlugStatusMessage(result.message);
      }
      return result;
    }

    if (isCurrent()) {
      setCheckingSlug(true);
    }

    try {
      const { data, error } = await supabase.rpc(
        'check_partner_slug_available',
        {
          p_slug: clean,
          p_invite_token: inviteData.token || null,
        }
      );

      if (error) {
        const result: SlugCheckResult = {
          available: false,
          code: 'ERROR',
          message: getSlugMessage('ERROR'),
        };
        if (isCurrent()) {
          setSlugTaken(false);
          setSlugCheckError(true);
          setSlugStatusMessage(result.message);
        }
        return result;
      }

      if (data && data.available === false) {
        const rawReason = String(data.reason || 'TAKEN').toUpperCase();
        const code =
          rawReason === 'RESERVED'
            ? 'RESERVED'
            : rawReason === 'INVALID_FORMAT'
              ? 'INVALID_FORMAT'
              : 'TAKEN';
        const result: SlugCheckResult = {
          available: false,
          code,
          message: getSlugMessage(code),
        };
        if (isCurrent()) {
          setSlugTaken(true);
          setSlugCheckError(false);
          setSlugStatusMessage(result.message);
        }
        return result;
      }

      const result: SlugCheckResult = {
        available: true,
        code: 'AVAILABLE',
        message: null,
      };
      if (isCurrent()) {
        setSlugTaken(false);
        setSlugCheckError(false);
        setSlugStatusMessage(null);
      }
      return result;
    } catch {
      const result: SlugCheckResult = {
        available: false,
        code: 'ERROR',
        message: getSlugMessage('ERROR'),
      };
      if (isCurrent()) {
        setSlugTaken(false);
        setSlugCheckError(true);
        setSlugStatusMessage(result.message);
      }
      return result;
    } finally {
      if (isCurrent()) {
        setCheckingSlug(false);
      }
    }
  };

  useEffect(() => {
    const clean = toFormSlug(preferredSlug);
    slugCheckSeqRef.current += 1;
    const seq = slugCheckSeqRef.current;

    if (clean.length === 0) {
      setSlugTaken(false);
      setSlugCheckError(false);
      setSlugStatusMessage(null);
      setCheckingSlug(false);
      return;
    }

    if (clean.length < SLUG_MIN_LENGTH) {
      setSlugTaken(true);
      setSlugCheckError(false);
      setSlugStatusMessage(
        `Store slug must be at least ${SLUG_MIN_LENGTH} characters long.`
      );
      setCheckingSlug(false);
      return;
    }

    if (clean.length > SLUG_MAX_LENGTH) {
      setSlugTaken(true);
      setSlugCheckError(false);
      setSlugStatusMessage(
        `Store slug must be ${SLUG_MAX_LENGTH} characters or fewer.`
      );
      setCheckingSlug(false);
      return;
    }

    if (isReservedSlug(clean)) {
      setSlugTaken(true);
      setSlugCheckError(false);
      setSlugStatusMessage(
        'This store slug is reserved or invalid. Please choose another.'
      );
      setCheckingSlug(false);
      return;
    }

    setCheckingSlug(true);
    const timer = window.setTimeout(() => {
      void verifySlugAvailability(clean, seq);
    }, 350);

    return () => {
      window.clearTimeout(timer);
    };
  }, [preferredSlug, inviteData.token]);

  const handleNameChange = (value: string) => {
    setFullName(value);
    if (errorMessage) setErrorMessage(null);
    if (!slugTouched) {
      setPreferredSlug(toFormSlug(value).slice(0, SLUG_MAX_LENGTH));
    }
  };

  const handleSlugChange = (value: string) => {
    setSlugTouched(true);
    if (errorMessage) setErrorMessage(null);
    setSlugTaken(false);
    setSlugCheckError(false);
    setSlugStatusMessage(null);
    setPreferredSlug(toFormSlug(value).slice(0, SLUG_MAX_LENGTH));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || checkingSlug) return;
    setErrorMessage(null);

    const cleanName = fullName.trim();
    const cleanEmail = email.trim().toLowerCase();
    const cleanPhone = phone.trim();
    const cleanSlug = toFormSlug(preferredSlug);

    if (!cleanName) {
      setErrorMessage('FULL NAME IS REQUIRED');
      return;
    }
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setErrorMessage('VALID EMAIL ADDRESS IS REQUIRED');
      return;
    }
    if (cleanSlug.length < SLUG_MIN_LENGTH) {
      setErrorMessage(
        `PREFERRED STORE SLUG MUST BE AT LEAST ${SLUG_MIN_LENGTH} CHARACTERS`
      );
      return;
    }
    if (cleanSlug.length > SLUG_MAX_LENGTH) {
      setErrorMessage(
        `PREFERRED STORE SLUG MUST BE ${SLUG_MAX_LENGTH} CHARACTERS OR FEWER`
      );
      return;
    }
    if (isReservedSlug(cleanSlug)) {
      setErrorMessage('PREFERRED STORE SLUG IS RESERVED OR INVALID');
      return;
    }
    if (!guidelinesAccepted) {
      setErrorMessage('PLEASE ACCEPT THE PARTNER GUIDELINES TO CONTINUE');
      return;
    }

    setSubmitting(true);

    try {
      const checkResult = await verifySlugAvailability(cleanSlug);
      if (!checkResult.available) {
        setErrorMessage(checkResult.message.toUpperCase());
        setSubmitting(false);
        return;
      }

      const { data: rpcRes, error: rpcError } = await supabase.rpc(
        'submit_invited_partner_profile',
        {
          p_invite_token: inviteData.token,
          p_full_name: cleanName,
          p_email: cleanEmail,
          p_phone: cleanPhone || null,
          p_preferred_slug: cleanSlug,
          p_platform_name: null,
          p_platform_url: null,
          p_channel_type: null,
          p_audience_size: null,
          p_location: null,
          p_notes: null,
        }
      );

      if (rpcError) throw rpcError;
      if (!rpcRes?.success) {
        throw new Error(rpcRes?.message || 'FAILED TO SUBMIT PROFILE');
      }

      const finalSlug = toFormSlug(rpcRes.preferred_slug || cleanSlug);
      if (onSubmitted) {
        onSubmitted({
          preferredSlug: finalSlug,
          fullName: cleanName,
          email: cleanEmail,
          phone: cleanPhone || null,
        });
      }
    } catch (err: any) {
      setErrorMessage(
        err?.message ? err.message.toUpperCase() : 'FAILED TO SUBMIT PROFILE'
      );
      setSubmitting(false);
    }
  };

  return (
    <div
      className={`${styles.formShell} ${onboardingStyles.partnerFont} ${onboardingStyles.fadeUp}`}
    >
      <div className={styles.eyebrow}>STEP 01 • PARTNER PROFILE</div>
      <h1 className={styles.title}>You’re Invited to NOMAD Partner Circle</h1>
      <p className={styles.description}>
        You have received a private invitation to join NOMAD as an Affiliate
        Partner. Enter your details and choose your storefront slug below to
        continue.
      </p>

      <form onSubmit={handleSubmit} className={styles.formStack} noValidate>
        <div className={styles.twoCols}>
          <div className={styles.field}>
            <label htmlFor="partner-profile-name" className={styles.label}>
              Full Name
            </label>
            <input
              id="partner-profile-name"
              type="text"
              autoComplete="name"
              className={styles.input}
              placeholder="Your full name"
              value={fullName}
              onChange={(e) => handleNameChange(e.target.value)}
              required
            />
          </div>

          <div className={styles.field}>
            <label htmlFor="partner-profile-email" className={styles.label}>
              Email Address
            </label>
            <input
              id="partner-profile-email"
              type="email"
              autoComplete="email"
              className={styles.input}
              placeholder="name@example.com"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (errorMessage) setErrorMessage(null);
              }}
              required
            />
          </div>
        </div>

        <div className={styles.twoCols}>
          <div className={styles.field}>
            <label htmlFor="partner-profile-phone" className={styles.label}>
              Phone <span className={styles.optionalTag}>(Optional)</span>
            </label>
            <input
              id="partner-profile-phone"
              type="tel"
              autoComplete="tel"
              className={styles.input}
              placeholder="+880 1XXX-XXXXXX"
              value={phone}
              onChange={(e) => {
                setPhone(e.target.value);
                if (errorMessage) setErrorMessage(null);
              }}
            />
          </div>

          <div className={styles.field}>
            <label htmlFor="partner-profile-slug" className={styles.label}>
              Preferred Store Slug
            </label>
            <input
              id="partner-profile-slug"
              type="text"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              maxLength={SLUG_MAX_LENGTH}
              className={styles.input}
              placeholder="e.g. your-store"
              value={preferredSlug}
              onChange={(e) => handleSlugChange(e.target.value)}
              required
            />
            {!checkingSlug &&
              (slugTaken || slugCheckError) &&
              slugStatusMessage && (
                <span
                  role="alert"
                  style={{
                    fontSize: '11px',
                    color: slugCheckError ? '#fbbf24' : '#f87171',
                    marginTop: '4px',
                    display: 'block',
                    lineHeight: 1.4,
                  }}
                >
                  {slugStatusMessage}
                </span>
              )}
          </div>
        </div>

        <div className={styles.slugBox}>{storePreviewUrl}</div>

        <div className={styles.guidelinesBlock}>
          <div
            className={`${styles.guidelinesCollapse} ${
              showGuidelines ? styles.guidelinesCollapseOpen : ''
            }`}
          >
            <div className={styles.guidelinesCollapseInner}>
              <div className={styles.guidelinesPanel}>
                <div className={styles.guidelinesHeading}>PARTNER GUIDELINES</div>
                <ul className={styles.guidelinesList}>
                  <li>
                    Provide accurate contact details and your own active channels.
                  </li>
                  <li>
                    Choose a clean storefront slug that represents your space
                    respectfully.
                  </li>
                  <li>
                    Keep promotions authentic, transparent, and aligned with NOMAD
                    standards.
                  </li>
                </ul>
              </div>
            </div>
          </div>

          <div className={styles.termsRow}>
            <label className={styles.termsLabel}>
              <input
                type="checkbox"
                className={styles.checkbox}
                checked={guidelinesAccepted}
                onChange={(e) => {
                  setGuidelinesAccepted(e.target.checked);
                  if (errorMessage) setErrorMessage(null);
                }}
              />
              <span className={styles.termsText}>
                I agree to follow the NOMAD Partner Guidelines.
              </span>
            </label>

            <button
              type="button"
              className={styles.guidelinesToggle}
              onClick={() => setShowGuidelines((prev) => !prev)}
            >
              {showGuidelines ? 'HIDE' : 'GUIDELINES'}
            </button>
          </div>
        </div>

        <div className={styles.submitGroup}>
          <button
            type="submit"
            disabled={
              submitting ||
              checkingSlug ||
              slugTaken ||
              slugCheckError ||
              !guidelinesAccepted
            }
            className={onboardingStyles.primaryBtn}
          >
            {submitting ? 'SAVING...' : 'SUBMIT'}
          </button>

          {errorMessage && (
            <div className={styles.errorBox} role="alert">
              {errorMessage}
            </div>
          )}
        </div>
      </form>
    </div>
  );
}
