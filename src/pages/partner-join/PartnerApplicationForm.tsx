import React, { useState } from 'react';
import { supabase } from '@/supabaseClient';
import { PartnerChannelType } from './partnerApplication.types';
import styles from './PartnerApplicationForm.module.css';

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

export default function PartnerApplicationForm() {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [preferredSlug, setPreferredSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [platformName, setPlatformName] = useState('');
  const [platformUrl, setPlatformUrl] = useState('');
  const [channelType, setChannelType] = useState<PartnerChannelType>('INSTAGRAM');
  const [audienceSize, setAudienceSize] = useState('');
  const [location, setLocation] = useState('');
  const [notes, setNotes] = useState('');
  const [termsAccepted, setTermsAccepted] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submittedSlug, setSubmittedSlug] = useState<string | null>(null);

  const effectiveSlug = normalizeSlug(preferredSlug || fullName);
  const origin =
    typeof window !== 'undefined' ? window.location.origin : 'https://nomadbd.vercel.app';
  const storePreviewUrl = `${origin}/${effectiveSlug || 'your-store'}`;

  const handleNameChange = (value: string) => {
    setFullName(value);
    if (!slugTouched) {
      setPreferredSlug(normalizeSlug(value));
    }
  };

  const handleSlugChange = (value: string) => {
    setSlugTouched(true);
    setPreferredSlug(normalizeSlug(value));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const cleanName = fullName.trim();
    const cleanEmail = email.trim().toLowerCase();
    const cleanPhone = phone.trim();
    const cleanSlug = normalizeSlug(preferredSlug || cleanName);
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
      setErrorMessage('PREFERRED STORE SLUG MUST BE AT LEAST 2 CHARACTERS');
      return;
    }
    if (!cleanPlatformName || !cleanPlatformUrl) {
      setErrorMessage('PLATFORM NAME AND LINK ARE REQUIRED');
      return;
    }
    if (!termsAccepted) {
      setErrorMessage('PLEASE ACCEPT THE PARTNER APPLICATION TERMS');
      return;
    }

    setSubmitting(true);

    try {
      const { data: existingSlugPartner, error: slugCheckError } = await supabase
        .from('affiliate_partners')
        .select('id')
        .eq('assigned_slug', cleanSlug)
        .maybeSingle();

      if (slugCheckError) throw slugCheckError;
      if (existingSlugPartner) {
        throw new Error('THIS STORE SLUG IS ALREADY IN USE. TRY ANOTHER SLUG.');
      }

      const { error: insertError } = await supabase
        .from('partner_applications')
        .insert([
          {
            full_name: cleanName,
            email: cleanEmail,
            phone: cleanPhone || null,
            preferred_slug: cleanSlug,
            platform_name: cleanPlatformName,
            platform_url: cleanPlatformUrl,
            channel_type: channelType,
            audience_size: cleanAudience || null,
            location: cleanLocation || null,
            notes: cleanNotes || null,
            terms_accepted: true,
            status: 'PENDING',
          },
        ]);

      if (insertError) throw insertError;

      setSubmittedSlug(cleanSlug);
    } catch (err: any) {
      setErrorMessage(
        err?.message ? err.message.toUpperCase() : 'FAILED TO SUBMIT APPLICATION'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const resetForm = () => {
    setFullName('');
    setEmail('');
    setPhone('');
    setPreferredSlug('');
    setSlugTouched(false);
    setPlatformName('');
    setPlatformUrl('');
    setChannelType('INSTAGRAM');
    setAudienceSize('');
    setLocation('');
    setNotes('');
    setTermsAccepted(false);
    setErrorMessage(null);
    setSubmittedSlug(null);
  };

  return (
    <div className={styles.formShell}>
      <div className={styles.eyebrow}>NOMAD PARTNER CIRCLE</div>
      <h1 className={styles.title}>Apply for Affiliate Partner Access</h1>
      <p className={styles.description}>
        Submit your profile and channel details for review. Approved applicants receive a private invitation link with a dedicated storefront slug.
      </p>

      {submittedSlug ? (
        <div className={styles.successBox}>
          <h2 className={styles.successHeading}>APPLICATION RECEIVED</h2>
          <p className={styles.successBody}>
            Your application for store slug{' '}
            <strong style={{ color: '#ffffff' }}>/{submittedSlug}</strong> has been submitted for admin review. Once approved, your private invitation will be sent to your email or WhatsApp.
          </p>
          <button type="button" onClick={resetForm} className={styles.resetBtn}>
            SUBMIT ANOTHER APPLICATION
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className={styles.formStack} noValidate>
          {errorMessage && <div className={styles.errorBox}>{errorMessage}</div>}

          <div className={styles.twoCols}>
            <div className={styles.field}>
              <label htmlFor="partner-app-name" className={styles.label}>
                Full Name *
              </label>
              <input
                id="partner-app-name"
                type="text"
                className={styles.input}
                placeholder="Your full name"
                value={fullName}
                onChange={(e) => handleNameChange(e.target.value)}
                required
              />
            </div>

            <div className={styles.field}>
              <label htmlFor="partner-app-email" className={styles.label}>
                Email Address *
              </label>
              <input
                id="partner-app-email"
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
              <label htmlFor="partner-app-phone" className={styles.label}>
                Phone / WhatsApp
              </label>
              <input
                id="partner-app-phone"
                type="tel"
                className={styles.input}
                placeholder="+8801XXXXXXXXX"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>

            <div className={styles.field}>
              <label htmlFor="partner-app-slug" className={styles.label}>
                Preferred Store Slug *
              </label>
              <input
                id="partner-app-slug"
                type="text"
                className={styles.input}
                placeholder="e.g. your-brand"
                value={preferredSlug}
                onChange={(e) => handleSlugChange(e.target.value)}
                required
              />
            </div>
          </div>

          <div className={styles.slugBox}>{storePreviewUrl}</div>

          <div className={styles.twoCols}>
            <div className={styles.field}>
              <label htmlFor="partner-app-channel" className={styles.label}>
                Primary Channel Type
              </label>
              <select
                id="partner-app-channel"
                className={styles.select}
                value={channelType}
                onChange={(e) => setChannelType(e.target.value as PartnerChannelType)}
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
              <label htmlFor="partner-app-platform-name" className={styles.label}>
                Social / Web Platform Name *
              </label>
              <input
                id="partner-app-platform-name"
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
            <label htmlFor="partner-app-platform-url" className={styles.label}>
              Social Media / Website Link *
            </label>
            <input
              id="partner-app-platform-url"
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
              <label htmlFor="partner-app-audience" className={styles.label}>
                Audience / Reach
              </label>
              <input
                id="partner-app-audience"
                type="text"
                className={styles.input}
                placeholder="e.g. 25K followers / 10K monthly visits"
                value={audienceSize}
                onChange={(e) => setAudienceSize(e.target.value)}
              />
            </div>

            <div className={styles.field}>
              <label htmlFor="partner-app-location" className={styles.label}>
                City / Country
              </label>
              <input
                id="partner-app-location"
                type="text"
                className={styles.input}
                placeholder="e.g. Dhaka, Bangladesh"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
              />
            </div>
          </div>

          <div className={styles.field}>
            <label htmlFor="partner-app-notes" className={styles.label}>
              Notes & Promotion Strategy
            </label>
            <textarea
              id="partner-app-notes"
              className={styles.textarea}
              placeholder="Tell us about your content style, audience fit, and how you plan to feature NOMAD..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          <label className={styles.termsLabel}>
            <input
              type="checkbox"
              className={styles.checkbox}
              checked={termsAccepted}
              onChange={(e) => setTermsAccepted(e.target.checked)}
            />
            <span className={styles.termsText}>
              I confirm that the provided information is accurate and agree to partner review guidelines. Invitation is subject to approval and slug availability.
            </span>
          </label>

          <button type="submit" disabled={submitting} className={styles.submitBtn}>
            {submitting ? 'SUBMITTING APPLICATION...' : 'SUBMIT APPLICATION'}
          </button>
        </form>
      )}
    </div>
  );
}
