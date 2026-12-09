import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { supabase } from '../../supabaseClient';

interface PolicySection {
  heading: string;
  body: string;
}

interface PolicyRecord {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  background_color: string;
  text_color: string;
  accent_color: string;
  font_family: string;
  sections: PolicySection[];
  updated_at: string;
}

export const PolicyPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const [policy, setPolicy] = useState<PolicyRecord | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [revealed, setRevealed] = useState<boolean>(false);

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }, [slug]);

  useEffect(() => {
    let isMounted = true;
    let rafId = 0;

    const fetchPolicy = async () => {
      setLoading(true);
      setRevealed(false);

      const { data } = await supabase
        .from('policy_pages')
        .select('*')
        .eq('slug', slug)
        .eq('is_published', true)
        .maybeSingle();

      if (!isMounted) return;

      setPolicy(data || null);
      setLoading(false);

      rafId = requestAnimationFrame(() => {
        if (isMounted) {
          setRevealed(true);
        }
      });
    };

    if (slug) fetchPolicy();

    return () => {
      isMounted = false;
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [slug]);

  if (loading) {
    return (
      <div style={styles.emptyState}>
        <span style={styles.loaderText}>LOADING DOCUMENT...</span>
      </div>
    );
  }

  if (!policy) {
    return (
      <div style={styles.emptyState}>
        <h2 style={styles.notFoundTitle}>DOCUMENT NOT FOUND</h2>
        <p style={styles.notFoundDesc}>
          THE REQUESTED POLICY DOCUMENT IS UNAVAILABLE OR UNPUBLISHED.
        </p>
        <Link to="/" style={styles.backBtn}>
          RETURN TO STOREFRONT
        </Link>
      </div>
    );
  }

  const bgColor = policy.background_color || '#000000';
  const textColor = policy.text_color || '#d4d4d4';
  const accentColor = policy.accent_color || '#ffffff';
  const fontFamily = policy.font_family || 'inherit';
  const sections = Array.isArray(policy.sections) ? policy.sections : [];

  return (
    <div
      style={{
        minHeight: '85vh',
        backgroundColor: bgColor,
        color: textColor,
        fontFamily,
        padding: '48px 24px 96px',
      }}
    >
      <div
        style={{
          ...styles.wrapper,
          opacity: revealed ? 1 : 0,
          transform: revealed ? 'translateY(0)' : 'translateY(10px)',
          transition:
            'opacity 0.45s cubic-bezier(0.22, 1, 0.36, 1), transform 0.45s cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      >
        <header style={styles.header}>
          <span style={styles.docLabel}>OFFICIAL POLICY DOCUMENT</span>
          <h1 style={{ ...styles.title, color: accentColor }}>
            {policy.title}
          </h1>
          {policy.subtitle && (
            <p style={styles.subtitle}>{policy.subtitle}</p>
          )}
          <span style={styles.updatedDate}>
            LAST UPDATED:{' '}
            {new Date(policy.updated_at)
              .toLocaleDateString('en-GB', {
                day: '2-digit',
                month: 'short',
                year: 'numeric',
              })
              .toUpperCase()}
          </span>
        </header>

        <div style={styles.sectionsList}>
          {sections.map((sec, idx) => (
            <section key={idx} style={styles.sectionBlock}>
              <h2 style={{ ...styles.sectionHeading, color: accentColor }}>
                {String(idx + 1).padStart(2, '0')}. {sec.heading}
              </h2>
              <p style={styles.sectionBody}>{sec.body}</p>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
};

const styles: Record<string, React.CSSProperties> = {
  wrapper: {
    maxWidth: '820px',
    margin: '0 auto',
  },
  header: {
    borderBottom: '1px solid #242424',
    paddingBottom: '32px',
    marginBottom: '48px',
  },
  docLabel: {
    display: 'block',
    fontSize: '10px',
    letterSpacing: '3px',
    color: '#a8a8a8',
    marginBottom: '14px',
  },
  title: {
    margin: 0,
    fontSize: '28px',
    fontWeight: 500,
    letterSpacing: '4px',
    textTransform: 'uppercase',
  },
  subtitle: {
    margin: '16px 0 0',
    fontSize: '12px',
    letterSpacing: '1.5px',
    lineHeight: '1.8',
    color: '#c2c2c2',
  },
  updatedDate: {
    display: 'inline-block',
    marginTop: '20px',
    fontSize: '10px',
    letterSpacing: '2px',
    color: '#a8a8a8',
  },
  sectionsList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '40px',
  },
  sectionBlock: {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
  },
  sectionHeading: {
    margin: 0,
    fontSize: '13px',
    fontWeight: 600,
    letterSpacing: '2.5px',
    textTransform: 'uppercase',
  },
  sectionBody: {
    margin: 0,
    fontSize: '13px',
    lineHeight: '1.9',
    letterSpacing: '0.5px',
    color: '#d4d4d4',
    whiteSpace: 'pre-line',
  },
  emptyState: {
    minHeight: '75vh',
    backgroundColor: '#000000',
    color: '#ffffff',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '24px',
    textAlign: 'center',
  },
  loaderText: {
    fontSize: '11px',
    letterSpacing: '3px',
    color: '#b0b0b0',
  },
  notFoundTitle: {
    fontSize: '16px',
    letterSpacing: '3px',
    margin: 0,
  },
  notFoundDesc: {
    fontSize: '11px',
    letterSpacing: '1.5px',
    color: '#b5b5b5',
    marginTop: '12px',
  },
  backBtn: {
    marginTop: '24px',
    padding: '12px 24px',
    border: '1px solid #3a3a3a',
    color: '#ffffff',
    textDecoration: 'none',
    fontSize: '10px',
    letterSpacing: '2px',
  },
};

export default PolicyPage;
