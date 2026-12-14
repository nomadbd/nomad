import React, { useEffect, useState } from 'react';
import { supabase } from '@/supabaseClient';
import {
  verifyAndLockInviteDevice,
  markInviteCompleted,
  InviteBlockReason,
} from '@/utils/inviteDeviceGuard';
import styles from './PartnerProfileForm.module.css';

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

function getBlockMessage(reason: InviteBlockReason | null): string {
  switch (reason) {
    case 'BLOCKED_BY_ADMIN':
      return 'THIS INVITATION LINK HAS BEEN BLOCKED BY ADMIN.';
    case 'EXPIRED':
      return 'THIS INVITATION LINK HAS EXPIRED.';
    case 'ALREADY_USED':
      return 'THIS INVITATION LINK HAS ALREADY BEEN USED.';
    case 'OTHER_DEVICE_BLOCKED':
      return 'THIS INVITATION LINK IS LOCKED TO ANOTHER DEVICE AND CANNOT BE FORWARDED.';
    case 'INVALID_INVITE':
    default:
      return 'INVALID OR UNAVAILABLE INVITATION LINK.';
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

  const [guardLoading, setGuardLoading] = useState(true);
  const [guardAllowed, setGuardAllowed] = useState(false);
  const [blockReason, setBlockReason] = useState<InviteBlockReason | null>(null);
  const [resolvedInviteId, setResolvedInviteId] = useState<string | number | undefined>(
    inviteData?.id
  );

  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    const runDeviceGuard = async () => {
      setGuardLoading(true);
      setErrorMessage(null);

      const res = await verifyAndLockInviteDevice(inviteData?.token);
      if (!active) return;

      if (res.invite?.id) {
        setResolvedInviteId(res.invite.id);
      }
      setGuardAllowed(res.allowed);
      setBlockReason(res.reason || null);
      setGuardLoading(false);
    };

    runDeviceGuard();

    return () => {
      active = false;
    };
  }, [inviteData?.token]);

  const activeSlug = normalizeSlug(
    preferredSlug || (!slugTouched ? fullName : '')
  );

  const origin =
    typeof window !== 'undefined'
      ? window.location.origin
      : 'https://nomadbd.vercel.app';
  const storePreviewUrl = `${origin}/${activeSlug || 'your-store'}`;

  const handleNameChange = (value: string) => {
    setFullName(value);
    if (errorMessage) setErrorMessage(null);
    if (!slugTouched) {
      setPreferredSlug(normalizeSlug(value));
    }
  };

  const handleSlugChange = (value: string) => {
    setSlugTouched(true);
    if (errorMessage) setErrorMessage(null);
    setPreferredSlug(normalizeSlug(value));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || !guardAllowed) return;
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

      if (resolvedInviteId) {
        await markInviteCompleted(resolvedInviteId);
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

  if (guardLoading) {
    return (
      <div className={styles.formShell}>
        <div className={styles.eyebrow}>PRIVATE INVITATION • STEP 01</div>
        <p className={styles.description}>VERIFYING INVITATION LINK...</p>
      </div>
    );
  }

  if (!guardAllowed) {
    return (
      <div className={styles.formShell}>
        <div className={styles.eyebrow}>PRIVATE INVITATION • ACCESS RESTRICTED</div>
        <h1 className={styles.title}>Invitation Unavailable</h1>
        <div className={styles.errorBox} role="alert">
          {getBlockMessage(blockReason)}
        </div>
      </div>
    );
  }

  return (
    <div className={styles.formShell}>
      <div className={styles.eyebrow}>PRIVATE INVITATION • STEP 01</div>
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
            disabled={submitting || !guidelinesAccepted}
            className={styles.submitBtn}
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
