import React, { useEffect, useState } from 'react';
import { supabase } from '@/supabaseClient';
import { PartnerChannelType } from './partnerProfile.types';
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

function normalizeUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

export default function PartnerProfileForm({
  inviteData,
  onSubmitted,
}: PartnerProfileFormProps) {
  const initialSlug = normalizeSlug(inviteData?.assigned_slug || '');

  const [fullName, setFullName] = useState(inviteData?.display_name || '');
  const [email, setEmail] = useState(inviteData?.email || '');
  const [phone, setPhone] = useState(inviteData?.phone || '');
  const [preferredSlug, setPreferredSlug] = useState(initialSlug);
  const [slugTouched, setSlugTouched] = useState(Boolean(initialSlug));
  const [platformName, setPlatformName] = useState('');
  const [platformUrl, setPlatformUrl] = useState('');
  const [channelType, setChannelType] = useState<PartnerChannelType>('INSTAGRAM');
  const [audienceSize, setAudienceSize] = useState('');
  const [location, setLocation] = useState('');
  const [notes, setNotes] = useState('');
  const [guidelinesAccepted, setGuidelinesAccepted] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submittedSlug, setSubmittedSlug] = useState<string | null>(null);

  useEffect(() => {
    if (!inviteData) return;
    if (inviteData.display_name && !fullName) {
      setFullName(inviteData.display_name);
    }
    if (inviteData.email && !email) {
      setEmail(inviteData.email);
    }
    if (inviteData.phone && !phone) {
      setPhone(inviteData.phone);
    }
    if (inviteData.assigned_slug && !slugTouched) {
      setPreferredSlug(normalizeSlug(inviteData.assigned_slug));
    }
  }, [inviteData]);

  const effectiveSlug = normalizeSlug(preferredSlug || initialSlug || fullName);
  const origin =
    typeof window !== 'undefined'
      ? window.location.origin
      : 'https://nomadbd.vercel.app';
  const storePreviewUrl = `${origin}/${effectiveSlug || 'your-store'}`;

  const handleNameChange = (value: string) => {
    setFullName(value);
    if (!slugTouched) {
      setPreferredSlug(normalizeSlug(value || initialSlug));
    }
  };

  const handleSlugChange = (value: string) => {
    setSlugTouched(true);
    setPreferredSlug(normalizeSlug(value));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setErrorMessage(null);

    const cleanName = fullName.trim();
    const cleanEmail = email.trim().toLowerCase();
    const cleanPhone = phone.trim();
    const cleanSlug = normalizeSlug(preferredSlug || initialSlug || cleanName);
    const cleanPlatformName = platformName.trim();
    const cleanPlatformUrl = normalizeUrl(platformUrl);
    const cleanAudience = audienceSize.trim();
    const cleanLocation = location.trim();
    const cleanNotes = notes.trim();

    if (!cleanName) {
      setErrorMessage('FULL NAME IS REQUIRED');
      return;
    }
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setErrorMessage('VALID EMAIL ADDRESS IS REQUIRED');
      return;
    }
    if (cleanSlug.length < 2) {
      setErrorMessage('STORE SLUG MUST BE AT LEAST 2 CHARACTERS');
      return;
    }
    if (!cleanPlatformName || !cleanPlatformUrl) {
      setErrorMessage('PLATFORM NAME AND LINK ARE REQUIRED');
      return;
    }
    if (!guidelinesAccepted) {
      setErrorMessage('PLEASE CONFIRM YOUR PROFILE DETAILS & PARTNER GUIDELINES');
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
          p_platform_name: cleanPlatformName,
          p_platform_url: cleanPlatformUrl,
          p_channel_type: channelType,
          p_audience_size: cleanAudience || null,
          p_location: cleanLocation || null,
          p_notes: cleanNotes || null,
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
      <h1 className={styles.title}>Confirm Your Partner Profile</h1>
      <p className={styles.description}>
        Complete your profile details and confirm your preferred storefront slug. Once verified, your final access link will be activated.
      </p>

      {submittedSlug ? (
        <div className={styles.successBox}>
          <h2 className={styles.successHeading}>PROFILE DETAILS CONFIRMED</h2>
          <p className={styles.successBody}>
            Thank you. Your profile and preferred storefront slug{' '}
            <strong style={{ color: '#ffffff' }}>/{submittedSlug}</strong> have been logged. Your private access link will be sent to your email or WhatsApp once finalized.
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className={styles.formStack} noValidate>
          {errorMessage && <div className={styles.errorBox}>{errorMessage}</div>}

          <div className={styles.twoCols}>
            <div className={styles.field}>
              <label htmlFor="partner-profile-name" className={styles.label}>
                Full Name *
              </label>
              <input
                id="partner-profile-name"
                type="text"
                className={styles.input}
                placeholder="Your full name"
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
                placeholder="name@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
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
                placeholder="+8801XXXXXXXXX"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>

            <div className={styles.field}>
              <label htmlFor="partner-profile-slug" className={styles.label}>
                Preferred Store Slug
              </label>
              <input
                id="partner-profile-slug"
                type="text"
                className={styles.input}
                placeholder={initialSlug || 'e.g. your-brand'}
                value={preferredSlug}
                onChange={(e) => handleSlugChange(e.target.value)}
              />
            </div>
          </div>

          <div className={styles.slugBox}>{storePreviewUrl}</div>

          <div className={styles.twoCols}>
            <div className={styles.field}>
              <label htmlFor="partner-profile-channel" className={styles.label}>
                Primary Channel Type
              </label>
              <select
                id="partner-profile-channel"
                className={styles.select}
                value={channelType}
                onChange={(e) =>
                  setChannelType(e.target.value as PartnerChannelType)
                }
              >
                <option value="INSTAGRAM">INSTAGRAM</option>
                <option value="YOUTUBE">YOUTUBE</option>
                <option value="TIKTOK">TIKTOK</option>
                <option value="FACEBOOK">FACEBOOK</option>
                <option value="WEBSITE_BLOG">WEBSITE / BLOG</option>
                <option value="OTHER">OTHER</option>
              </select>
            </div>

            <div className={styles.field}>
              <label
                htmlFor="partner-profile-platform-name"
                className={styles.label}
              >
                Social / Web Platform Name *
              </label>
              <input
                id="partner-profile-platform-name"
                type="text"
                className={styles.input}
                placeholder="Handle, page, or publication name"
                value={platformName}
                onChange={(e) => setPlatformName(e.target.value)}
                required
              />
            </div>
          </div>

          <div className={styles.field}>
            <label
              htmlFor="partner-profile-platform-url"
              className={styles.label}
            >
              Social Media / Website Link *
            </label>
            <input
              id="partner-profile-platform-url"
              type="url"
              className={styles.input}
              placeholder="https://instagram.com/yourhandle"
              value={platformUrl}
              onChange={(e) => setPlatformUrl(e.target.value)}
              required
            />
          </div>

          <div className={styles.twoCols}>
            <div className={styles.field}>
              <label htmlFor="partner-profile-audience" className={styles.label}>
                Audience / Reach
              </label>
              <input
                id="partner-profile-audience"
                type="text"
                className={styles.input}
                placeholder="e.g. 25K followers / 10K monthly visits"
                value={audienceSize}
                onChange={(e) => setAudienceSize(e.target.value)}
              />
            </div>

            <div className={styles.field}>
              <label htmlFor="partner-profile-location" className={styles.label}>
                City / Country
              </label>
              <input
                id="partner-profile-location"
                type="text"
                className={styles.input}
                placeholder="e.g. Dhaka, Bangladesh"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
              />
            </div>
          </div>

          <div className={styles.field}>
            <label htmlFor="partner-profile-notes" className={styles.label}>
              Notes & Curation Preferences
            </label>
            <textarea
              id="partner-profile-notes"
              className={styles.textarea}
              placeholder="Share any preferences on how you plan to feature NOMAD..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          <label className={styles.termsLabel}>
            <input
              type="checkbox"
              className={styles.checkbox}
              checked={guidelinesAccepted}
              onChange={(e) => setGuidelinesAccepted(e.target.checked)}
            />
            <span className={styles.termsText}>
              I confirm that the provided profile details are accurate and agree to NOMAD Partner Circle guidelines.
            </span>
          </label>

          <button
            type="submit"
            disabled={submitting}
            className={styles.submitBtn}
          >
            {submitting ? 'SAVING PROFILE...' : 'CONFIRM & SUBMIT PROFILE'}
          </button>
        </form>
      )}
    </div>
  );
}
