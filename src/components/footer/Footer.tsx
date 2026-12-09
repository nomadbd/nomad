import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../../supabaseClient';

interface FooterSettings {
  id: string;
  brand_name: string;
  tagline: string;
  copyright_text: string;
  contact_email: string;
  contact_phone: string;
}

interface FooterLink {
  id: string;
  column_title: string;
  label: string;
  link_type: string;
  target_url: string;
  visibility: string;
  open_in_new_tab: boolean;
  sort_order: number;
  is_active: boolean;
}

interface PolicySummary {
  id: string;
  slug: string;
  title: string;
  sort_order: number;
}

const normalizeExternalUrl = (rawUrl: string): string => {
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';
  if (/^(https?:\/\/|mailto:|tel:)/i.test(trimmed)) {
    return trimmed;
  }
  return `https://${trimmed.replace(/^\/+/, '')}`;
};

export const Footer: React.FC = () => {
  const [settings, setSettings] = useState<FooterSettings | null>(null);
  const [links, setLinks] = useState<FooterLink[]>([]);
  const [policies, setPolicies] = useState<PolicySummary[]>([]);
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({});

  useEffect(() => {
    let isMounted = true;

    const loadFooterData = async () => {
      const [settingsRes, linksRes, policiesRes] = await Promise.all([
        supabase
          .from('footer_settings')
          .select('id, brand_name, tagline, copyright_text, contact_email, contact_phone')
          .eq('id', 'default')
          .maybeSingle(),
        supabase
          .from('footer_links')
          .select('*')
          .eq('is_active', true)
          .order('sort_order', { ascending: true }),
        supabase
          .from('policy_pages')
          .select('id, slug, title, sort_order')
          .eq('is_published', true)
          .neq('slug', 'ambassador-terms')
          .order('sort_order', { ascending: true }),
      ]);

      if (!isMounted) return;

      if (settingsRes.data) setSettings(settingsRes.data);
      if (linksRes.data) setLinks(linksRes.data);
      if (policiesRes.data) setPolicies(policiesRes.data);
    };

    loadFooterData();

    return () => {
      isMounted = false;
    };
  }, []);

  const socialItems = links.filter(
    (item) => item.column_title.trim().toUpperCase() === 'SOCIAL'
  );

  const navItems = links.filter(
    (item) => item.column_title.trim().toUpperCase() !== 'SOCIAL'
  );

  const groupedColumns = navItems.reduce<Record<string, FooterLink[]>>(
    (acc, item) => {
      const key = (item.column_title || 'LINKS').trim().toUpperCase();
      if (!acc[key]) acc[key] = [];
      acc[key].push(item);
      return acc;
    },
    {}
  );

  const toggleGroup = (key: string) => {
    setOpenGroups((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const brandName = settings?.brand_name || 'NOMAD';
  const tagline = settings?.tagline || '';

  // ফোন নম্বর থেকে অপ্রয়োজনীয় চিহ্ন বাদ দিয়ে tel ও WhatsApp লিংক তৈরি
  const rawPhone = (settings?.contact_phone || '').trim();
  const digitsOnlyPhone = rawPhone.replace(/\D/g, '');
  const whatsappPhone =
    digitsOnlyPhone.startsWith('0') && digitsOnlyPhone.length === 11
      ? `88${digitsOnlyPhone}`
      : digitsOnlyPhone;

  const callHref = rawPhone ? `tel:${rawPhone.replace(/\s+/g, '')}` : '';
  const whatsappHref = whatsappPhone ? `https://wa.me/${whatsappPhone}` : '';
  const emailHref = settings?.contact_email
    ? `mailto:${settings.contact_email.trim()}`
    : '';

  const hasContactActions = Boolean(callHref || whatsappHref || emailHref);

  const year = new Date().getFullYear().toString();
  const copyright = (
    settings?.copyright_text || `© ${year} ${brandName}. ALL RIGHTS RESERVED.`
  ).replace('{YEAR}', year);

  const renderAnchorOrLink = (
    label: string,
    targetUrl: string,
    linkType: string,
    openInNewTab: boolean,
    styleObj: React.CSSProperties,
    forceExternal = false
  ) => {
    const trimmedUrl = (targetUrl || '').trim();
    if (!trimmedUrl) return null;

    const isInternalRoute =
      !forceExternal &&
      linkType !== 'external' &&
      (linkType === 'internal' || trimmedUrl.startsWith('/'));

    if (isInternalRoute) {
      const internalPath = trimmedUrl.startsWith('/')
        ? trimmedUrl
        : `/${trimmedUrl}`;

      return (
        <Link
          to={internalPath}
          target={openInNewTab ? '_blank' : undefined}
          style={styleObj}
        >
          {label}
        </Link>
      );
    }

    const href = normalizeExternalUrl(trimmedUrl);
    const shouldOpenNewTab = openInNewTab || href.startsWith('http');

    return (
      <a
        href={href}
        target={shouldOpenNewTab ? '_blank' : '_self'}
        rel={shouldOpenNewTab ? 'noopener noreferrer' : undefined}
        style={styleObj}
      >
        {label}
      </a>
    );
  };

  return (
    <footer style={styles.footer}>
      <div style={styles.container}>
        <div style={styles.mainLayout}>
          <div style={styles.brandPane}>
            <Link to="/" style={styles.brandTitle}>
              {brandName}
            </Link>
            {tagline && <p style={styles.brandStatement}>{tagline}</p>}

            {hasContactActions && (
              <div style={styles.contactBlock}>
                <span style={styles.contactHeading}>CONTACT</span>
                <div style={styles.contactActions}>
                  {callHref && (
                    <a href={callHref} style={styles.contactActionLink}>
                      Call
                    </a>
                  )}
                  {whatsappHref && (
                    <a
                      href={whatsappHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={styles.contactActionLink}
                    >
                      WhatsApp
                    </a>
                  )}
                  {emailHref && (
                    <a href={emailHref} style={styles.contactActionLink}>
                      Email
                    </a>
                  )}
                </div>
              </div>
            )}
          </div>

          <div style={styles.columnsPane}>
            {Object.entries(groupedColumns).map(([colTitle, items]) => (
              <div key={colTitle} style={styles.columnBlock}>
                <h4 style={styles.columnHeading}>{colTitle}</h4>
                <ul style={styles.twoColList}>
                  {items.map((item) => (
                    <li key={item.id} style={styles.listRow}>
                      {renderAnchorOrLink(
                        item.label,
                        item.target_url,
                        item.link_type,
                        item.open_in_new_tab,
                        styles.linkItem
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}

            {policies.length > 0 && (
              <div style={styles.columnBlock}>
                <button
                  type="button"
                  onClick={() => toggleGroup('policies')}
                  style={styles.accordionBtn}
                >
                  <span style={styles.columnHeading}>LEGAL & POLICIES</span>
                  <span style={styles.chevron}>
                    {openGroups['policies'] ? '−' : '⌄'}
                  </span>
                </button>
                <ul style={styles.twoColList}>
                  {policies.map((policy) => (
                    <li key={policy.id} style={styles.listRow}>
                      <Link
                        to={`/policy/${policy.slug}`}
                        style={styles.linkItem}
                      >
                        {policy.title}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>

        {socialItems.length > 0 && (
          <div style={styles.socialRow}>
            <span style={styles.socialLabel}>FOLLOW</span>
            <div style={styles.socialLinks}>
              {socialItems.map((item) => (
                <React.Fragment key={item.id}>
                  {renderAnchorOrLink(
                    item.label,
                    item.target_url,
                    item.link_type,
                    item.open_in_new_tab,
                    styles.socialLinkItem,
                    true
                  )}
                </React.Fragment>
              ))}
            </div>
          </div>
        )}

        <div style={styles.bottomRow}>
          <p style={styles.copyright}>{copyright}</p>
          <span style={styles.storeTag}>OFFICIAL STOREFRONT</span>
        </div>
      </div>
    </footer>
  );
};

const styles: Record<string, React.CSSProperties> = {
  footer: {
    backgroundColor: '#030303',
    color: '#e5e5e5',
    borderTop: '1px solid #1a1a1a',
    width: '100%',
    marginTop: '72px',
  },
  container: {
    maxWidth: '1360px',
    margin: '0 auto',
    padding: '56px 24px 32px',
  },
  mainLayout: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
    gap: '48px',
    paddingBottom: '44px',
    borderBottom: '1px solid #171717',
  },
  brandPane: {
    display: 'flex',
    flexDirection: 'column',
    gap: '18px',
    maxWidth: '420px',
  },
  brandTitle: {
    color: '#ffffff',
    textDecoration: 'none',
    fontSize: '22px',
    fontWeight: 600,
    letterSpacing: '5px',
    textTransform: 'uppercase',
  },
  brandStatement: {
    margin: 0,
    fontSize: '15px',
    lineHeight: '1.75',
    color: '#b5b5b5',
    letterSpacing: '0.3px',
  },
  contactBlock: {
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
    marginTop: '6px',
  },
  contactHeading: {
    fontSize: '11px',
    fontWeight: 600,
    letterSpacing: '2px',
    color: '#777777',
    textTransform: 'uppercase',
  },
  contactActions: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: '20px',
  },
  contactActionLink: {
    color: '#d4d4d4',
    textDecoration: 'none',
    fontSize: '13px',
    letterSpacing: '0.8px',
    lineHeight: 1.5,
  },
  columnsPane: {
    display: 'flex',
    flexDirection: 'column',
    gap: '32px',
  },
  columnBlock: {
    display: 'flex',
    flexDirection: 'column',
    gap: '14px',
  },
  columnHeading: {
    margin: 0,
    fontSize: '13px',
    fontWeight: 600,
    letterSpacing: '1.5px',
    color: '#ffffff',
    textTransform: 'uppercase',
  },
  accordionBtn: {
    background: 'transparent',
    border: 'none',
    padding: 0,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    cursor: 'pointer',
  },
  chevron: {
    color: '#888888',
    fontSize: '14px',
    lineHeight: 1,
  },
  twoColList: {
    listStyle: 'none',
    margin: 0,
    padding: 0,
    display: 'grid',
    gridTemplateColumns: 'repeat(2, minmax(120px, 1fr))',
    gap: '12px 28px',
  },
  listRow: {
    margin: 0,
  },
  linkItem: {
    color: '#a3a3a3',
    textDecoration: 'none',
    fontSize: '13px',
    letterSpacing: '0.4px',
    lineHeight: 1.5,
  },
  socialRow: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '16px',
    padding: '22px 0',
    borderBottom: '1px solid #171717',
  },
  socialLabel: {
    fontSize: '11px',
    letterSpacing: '2.5px',
    color: '#777777',
    textTransform: 'uppercase',
  },
  socialLinks: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: '20px',
  },
  socialLinkItem: {
    color: '#d4d4d4',
    textDecoration: 'none',
    fontSize: '13px',
    letterSpacing: '0.8px',
    lineHeight: 1.5,
  },
  bottomRow: {
    paddingTop: '24px',
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '14px',
  },
  copyright: {
    margin: 0,
    fontSize: '12px',
    color: '#737373',
    letterSpacing: '0.6px',
  },
  storeTag: {
    fontSize: '10px',
    letterSpacing: '2.2px',
    color: '#666666',
    border: '1px solid #1d1d1d',
    padding: '5px 10px',
    textTransform: 'uppercase',
  },
};

export default Footer;
