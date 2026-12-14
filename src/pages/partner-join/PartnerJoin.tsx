import React, { useState } from 'react';
import { supabase } from '@/supabaseClient';
import styles from './PartnerProfileForm.module.css';

export interface PartnerProfileFormProps {
  inviteData: {
    id?: string;
    token: string;
    assigned_slug: string;
    display_name?: string | null;
    email?: string | null;
    phone?: string | null;
    commission_rate?: number | null;
    discount_percent?: number | null;
    source_type?: string | null;
    source_note?: string | null;
  };
  onSubmitted?: (preferredSlug: string) => void;
}

function normalizeSlug(raw: string): string {
  return raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export default function PartnerProfileForm({
  inviteData,
  onSubmitted,
}: PartnerProfileFormProps) {
  const adminName = (inviteData?.display_name || '').trim();
  const adminEmail = (inviteData?.email || '').trim();
  const adminPhone = (inviteData?.phone || '').trim();
  const initialSlug = normalizeSlug(inviteData?.assigned_slug || '');

  const sourceLabel =
    (inviteData?.source_type || '').trim() ||
    'Direct NOMAD Admin Invitation';
  const sourcePurposeNote =
    (inviteData?.source_note || '').trim() ||
    'Your details were entered solely to deliver this private invitation and suggest a storefront slug. Joining is optional—if you do not wish to participate, you may safely leave this page without submitting.';

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [preferredSlug, setPreferredSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [guidelinesAccepted, setGuidelinesAccepted] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submittedSlug, setSubmittedSlug] = useState<string | null>(null);

  const fallbackSlugSource =
    preferredSlug || initialSlug || fullName || adminName;
  const effectiveSlug = normalizeSlug(fallbackSlugSource);

  const origin =
    typeof window !== 'undefined'
      ? window.location.origin
      : 'https://nomadbd.vercel.app';
  const storePreviewUrl = `${origin}/${effectiveSlug || 'your-store'}`;

  const handleNameChange = (value: string) => {
    setFullName(value);
    if (errorMessage) setErrorMessage(null);
    if (!slugTouched && !initialSlug) {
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
    if (submitting) return;
    setErrorMessage(null);

    const cleanName = (fullName || adminName).trim();
    const cleanEmail = (email || adminEmail).trim().toLowerCase();
    const cleanPhone = (phone || adminPhone).trim();
    const cleanSlug = normalizeSlug(preferredSlug || initialSlug || cleanName);

    if (!cleanName) {
      setErrorMessage('FULL NAME IS REQUIRED TO JOIN');
      return;
    }
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setErrorMessage('VALID EMAIL ADDRESS IS REQUIRED TO JOIN');
      return;
    }
    if (cleanSlug.length < 2) {
      setErrorMessage('PREFERRED STORE SLUG MUST BE AT LEAST 2 CHARACTERS');
      return;
    }
    if (!guidelinesAccepted) {
      setErrorMessage(
        'PLEASE ACCEPT THE INVITATION & PARTNER GUIDELINES TO CONTINUE'
      );
      return;
    }

    setSubmitting(true);

    try {
      const { data: rpcRes, error: rpcError } = await supabase.rpc(
        'submit_invited_partner_profile',
        {
          p_invite_token: inviteData.token || inviteData.assigned_slug,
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
        throw new Error(rpcRes?.message || 'FAILED TO SUBMIT PARTNER PROFILE');
      }

      const finalSlug = rpcRes.preferred_slug || cleanSlug;
      setSubmittedSlug(finalSlug);
      if (onSubmitted) {
        onSubmitted(finalSlug);
      }
    } catch (err: any) {
      setErrorMessage(
        err?.message ? err.message.toUpperCase() : 'FAILED TO SUBMIT PROFILE'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className={styles.formShell}>
      <div className={styles.eyebrow}>PRIVATE INVITATION • STEP 01</div>
      <h1 className={styles.title}>You’re Invited to NOMAD Partner Circle</h1>
      <p className={styles.description}>
        You have received a private invitation from NOMAD. If you would like to join the circle, submit your details below—joining is completely optional and you may close this page anytime if you prefer not to participate.
      </p>

      <div
        style={{
          backgroundColor: '#0c0c0f',
          border: '1px solid #222228',
          borderRadius: '8px',
          padding: '12px 14px',
          marginBottom: '16px',
          fontSize: '11px',
          lineHeight: '1.55',
          color: '#a1a1aa',
        }}
      >
        <div
          style={{
            fontFamily: 'monospace',
            fontSize: '10px',
            letterSpacing: '0.8px',
            textTransform: 'uppercase',
            color: '#e4e4e7',
            marginBottom: '4px',
          }}
        >
          INVITATION SOURCE & PRIVACY NOTICE · {sourceLabel}
        </div>
        <div>{sourcePurposeNote}</div>
      </div>

      {submittedSlug ? (
        <div className={styles.successBox}>
          <h2 className={styles.successHeading}>INVITATION RESPONSE RECEIVED</h2>
          <p className={styles.successBody}>
            Thank you for choosing to join. Your details and preferred slug{' '}
            <strong style={{ color: '#ffffff' }}>/{submittedSlug}</strong> have
            been recorded for the next step of your private invitation.
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className={styles.formStack} noValidate>
          <div className={styles.twoCols}>
            <div className={styles.field}>
              <label htmlFor="partner-profile-name" className={styles.label}>
                Full Name *
              </label>
              <input
                id="partner-profile-name"
                type="text"
                className={styles.input}
                placeholder={adminName || 'Your full name'}
                value={fullName}
                onChange={(e) => handleNameChange(e.target.value)}
                required
              />
            </div>

            <div className={styles.field}>
              <label htmlFor="partner-profile-email" className={styles.label}>
                Email Address *
              </label>
              <input
                id="partner-profile-email"
                type="email"
                className={styles.input}
                placeholder={adminEmail || 'name@example.com'}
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
                Phone / WhatsApp
              </label>
              <input
                id="partner-profile-phone"
                type="tel"
                className={styles.input}
                placeholder={adminPhone || '+8801XXXXXXXXX'}
                value={phone}
                onChange={(e) => {
                  setPhone(e.target.value);
                  if (errorMessage) setErrorMessage(null);
                }}
              />
            </div>

            <div className={styles.field}>
              <label htmlFor="partner-profile-slug" className={styles.label}>
                Preferred Store Slug *
              </label>
              <input
                id="partner-profile-slug"
                type="text"
                className={styles.input}
                placeholder={initialSlug || 'e.g. your-brand'}
                value={preferredSlug}
                onChange={(e) => handleSlugChange(e.target.value)}
                required
              />
            </div>
          </div>

          <div className={styles.slugBox}>{storePreviewUrl}</div>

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
              I want to join NOMAD Partner Circle voluntarily, consent to using
              the details I provide for this invitation, and agree to the
              partner guidelines.
            </span>
          </label>

          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '10px',
              marginTop: '4px',
            }}
          >
            <button
              type="submit"
              disabled={submitting}
              className={styles.submitBtn}
            >
              {submitting ? 'SUBMITTING...' : 'JOIN & SUBMIT DETAILS'}
            </button>

            {errorMessage && (
              <div className={styles.errorBox} role="alert">
                {errorMessage}
              </div>
            )}
          </div>
        </form>
      )}
    </div>
  );
}
