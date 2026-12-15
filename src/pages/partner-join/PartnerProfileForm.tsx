import React, { useEffect, useState } from 'react';
import { supabase } from '@/supabaseClient';
import * as reservedSlugModule from '@/reservedSlugs';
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

function normalizeSlug(raw: string): string {
  return raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function checkLocalReservedSlug(slug: string): boolean {
  const mod = reservedSlugModule as Record<string, any>;
  if (typeof mod.isReservedSlug === 'function') {
    return Boolean(mod.isReservedSlug(slug));
  }
  if (Array.isArray(mod.RESERVED_SLUGS)) {
    return mod.RESERVED_SLUGS.map((s: string) => s.toLowerCase()).includes(slug);
  }
  if (Array.isArray(mod.reservedSlugs)) {
    return mod.reservedSlugs.map((s: string) => s.toLowerCase()).includes(slug);
  }
  if (Array.isArray(mod.default)) {
    return mod.default.map((s: string) => s.toLowerCase()).includes(slug);
  }
  return false;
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
  const [slugStatusMessage, setSlugStatusMessage] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const activeSlug = normalizeSlug(
    preferredSlug || (!slugTouched ? fullName : '')
  );

  const origin =
    typeof window !== 'undefined'
      ? window.location.origin
      : 'https://nomadbd.vercel.app';
  const storePreviewUrl = `${origin}/${activeSlug || 'your-store'}`;

  const verifySlugAvailability = async (slugToCheck: string): Promise<boolean> => {
    const clean = normalizeSlug(slugToCheck);
    if (clean.length < 2) {
      setSlugTaken(false);
      setSlugStatusMessage(null);
      return false;
    }

    if (checkLocalReservedSlug(clean)) {
      setSlugTaken(true);
      setSlugStatusMessage(
        'এই স্লাগটি সংরক্ষিত অথবা ইতিমধ্যে ব্যবহৃত, অনুগ্রহ করে অন্যটা দিয়ে চেষ্টা করুন।'
      );
      return false;
    }

    setCheckingSlug(true);
    try {
      const { data, error } = await supabase.rpc(
        'check_partner_slug_available',
        {
          p_slug: clean,
          p_invite_token: inviteData.token || null,
        }
      );

      if (error) {
        setSlugTaken(false);
        setSlugStatusMessage(null);
        return true;
      }

      if (data && data.available === false) {
        setSlugTaken(true);
        setSlugStatusMessage(
          data.reason === 'RESERVED'
            ? 'এই স্লাগটি সংরক্ষিত, অনুগ্রহ করে অন্যটা দিয়ে চেষ্টা করুন।'
            : 'এই স্লাগটি ইতিমধ্যে ব্যবহৃত হয়েছে, অনুগ্রহ করে অন্যটা দিয়ে চেষ্টা করুন।'
        );
        return false;
      }

      setSlugTaken(false);
      setSlugStatusMessage(null);
      return true;
    } catch {
      setSlugTaken(false);
      setSlugStatusMessage(null);
      return true;
    } finally {
      setCheckingSlug(false);
    }
  };

  useEffect(() => {
    const clean = normalizeSlug(preferredSlug);
    if (clean.length < 2) {
      setSlugTaken(false);
      setSlugStatusMessage(null);
      setCheckingSlug(false);
      return;
    }

    if (checkLocalReservedSlug(clean)) {
      setSlugTaken(true);
      setSlugStatusMessage(
        'এই স্লাগটি সংরক্ষিত অথবা ইতিমধ্যে ব্যবহৃত, অনুগ্রহ করে অন্যটা দিয়ে চেষ্টা করুন।'
      );
      setCheckingSlug(false);
      return;
    }

    setCheckingSlug(true);
    const timer = setTimeout(() => {
      void verifySlugAvailability(clean);
    }, 350);

    return () => clearTimeout(timer);
  }, [preferredSlug, inviteData.token]);

  const handleNameChange = (value: string) => {
    setFullName(value);
    if (errorMessage) setErrorMessage(null);
    if (!slugTouched) {
      const nextSlug = normalizeSlug(value);
      setPreferredSlug(nextSlug);
    }
  };

  const handleSlugChange = (value: string) => {
    setSlugTouched(true);
    if (errorMessage) setErrorMessage(null);
    setSlugTaken(false);
    setSlugStatusMessage(null);
    setPreferredSlug(normalizeSlug(value));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || checkingSlug) return;
    setErrorMessage(null);

    const cleanName = fullName.trim();
    const cleanEmail = email.trim().toLowerCase();
    const cleanPhone = phone.trim();
    const cleanSlug = normalizeSlug(preferredSlug);

    if (!cleanName) {
      setErrorMessage('FULL NAME IS REQUIRED');
      return;
    }
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setErrorMessage('VALID EMAIL ADDRESS IS REQUIRED');
      return;
    }
    if (cleanSlug.length < 2) {
      setErrorMessage('PREFERRED STORE SLUG MUST BE AT LEAST 2 CHARACTERS');
      return;
    }
    if (!guidelinesAccepted) {
      setErrorMessage('PLEASE ACCEPT THE PARTNER GUIDELINES TO CONTINUE');
      return;
    }

    setSubmitting(true);

    try {
      const isAvailable = await verifySlugAvailability(cleanSlug);
      if (!isAvailable) {
        setErrorMessage('এই স্লাগটি ইতিমধ্যে ব্যবহৃত বা সংরক্ষিত, অন্যটা দিয়ে চেষ্টা করুন।');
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

      const finalSlug = normalizeSlug(rpcRes.preferred_slug || cleanSlug);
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
              className={styles.input}
              placeholder="e.g. your-store"
              value={preferredSlug}
              onChange={(e) => handleSlugChange(e.target.value)}
              required
            />
            {checkingSlug && (
              <span
                style={{
                  fontSize: '11px',
                  color: '#93c5fd',
                  marginTop: '4px',
                  display: 'block',
                }}
              >
                স্লাগ যাচাই করা হচ্ছে...
              </span>
            )}
            {!checkingSlug && slugTaken && slugStatusMessage && (
              <span
                role="alert"
                style={{
                  fontSize: '11px',
                  color: '#f87171',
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
            disabled={submitting || checkingSlug || slugTaken || !guidelinesAccepted}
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
