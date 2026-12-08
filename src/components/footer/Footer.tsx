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
  ambassador_notice: string;
  main_store_notice: string;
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

interface FooterProps {
  storeType?: 'main' | 'ambassador';
}

export const Footer: React.FC<FooterProps> = ({ storeType = 'main' }) => {
  const [settings, setSettings] = useState<FooterSettings | null>(null);
  const [links, setLinks] = useState<FooterLink[]>([]);
  const [policies, setPolicies] = useState<PolicySummary[]>([]);

  useEffect(() => {
    let isMounted = true;

    const loadFooterData = async () => {
      const [settingsRes, linksRes, policiesRes] = await Promise.all([
        supabase
          .from('footer_settings')
          .select('*')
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

  const visibleLinks = links.filter(
    (item) => item.visibility === 'all' || item.visibility === storeType
  );

  const groupedColumns = visibleLinks.reduce<Record<string, FooterLink[]>>(
    (acc, item) => {
      const key = (item.column_title || 'LINKS').trim().toUpperCase();
      if (!acc[key]) acc[key] = [];
      acc[key].push(item);
      return acc;
    },
    {}
  );

  const brandName = settings?.brand_name || 'NOMAD';
  const tagline = settings?.tagline || '';
  const activeNotice =
    storeType === 'ambassador'
      ? settings?.ambassador_notice
      : settings?.main_store_notice;

  const year = new Date().getFullYear().toString();
  const copyright = (
    settings?.copyright_text || `© ${year} ${brandName}. ALL RIGHTS RESERVED.`
  ).replace('{YEAR}', year);

  return (
    <footer style={styles.footer}>
      {activeNotice && (
        <div style={styles.noticeBar}>
          <span style={styles.noticeDot} />
          <p style={styles.noticeText}>{activeNotice}</p>
        </div>
      )}

      <div style={styles.container}>
        <div style={styles.topGrid}>
          <div style={styles.brandCol}>
            <Link to="/" style={styles.brandLogo}>
              {brandName}
            </Link>
            {tagline && <p style={styles.tagline}>{tagline}</p>}

            {(settings?.contact_email || settings?.contact_phone) && (
              <div style={styles.contactBlock}>
                <span style={styles.colHeading}>CLIENT CONCIERGE</span>
                {settings.contact_email && (
                  <a
                    href={`mailto:${settings.contact_email}`}
                    style={styles.contactLink}
                  >
                    {settings.contact_email}
                  </a>
                )}
                {settings.contact_phone && (
                  <a
                    href={`tel:${settings.contact_phone}`}
                    style={styles.contactLink}
                  >
                    {settings.contact_phone}
                  </a>
                )}
              </div>
            )}
          </div>

          {Object.entries(groupedColumns).map(([colTitle, items]) => (
            <div key={colTitle} style={styles.linkCol}>
              <h4 style={styles.colHeading}>{colTitle}</h4>
              <ul style={styles.linkList}>
                {items.map((item) => {
                  const isExternal =
                    item.link_type === 'external' ||
                    item.target_url.startsWith('http');

                  return (
                    <li key={item.id} style={styles.linkItem}>
                      {isExternal ? (
                        <a
                          href={item.target_url}
                          target={item.open_in_new_tab ? '_blank' : '_self'}
                          rel={
                            item.open_in_new_tab
                              ? 'noopener noreferrer'
                              : undefined
                          }
                          style={styles.linkAnchor}
                        >
                          {item.label}
                        </a>
                      ) : (
                        <Link
                          to={item.target_url}
                          target={item.open_in_new_tab ? '_blank' : undefined}
                          style={styles.linkAnchor}
                        >
                          {item.label}
                        </Link>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}

          {policies.length > 0 && (
            <div style={styles.linkCol}>
              <h4 style={styles.colHeading}>LEGAL & POLICIES</h4>
              <ul style={styles.linkList}>
                {policies.map((policy) => (
                  <li key={policy.id} style={styles.linkItem}>
                    <Link
                      to={`/policy/${policy.slug}`}
                      style={styles.linkAnchor}
                    >
                      {policy.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div style={styles.bottomBar}>
          <p style={styles.copyright}>{copyright}</p>
          <span style={styles.editionTag}>
            {storeType === 'ambassador'
              ? 'PARTNER STOREFRONT'
              : 'OFFICIAL STOREFRONT'}
          </span>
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
    marginTop: '80px',
    fontFamily: 'inherit',
  },
  noticeBar: {
    borderBottom: '1px solid #141414',
    backgroundColor: '#070707',
    padding: '12px 24px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '10px',
  },
  noticeDot: {
    width: '5px',
    height: '5px',
    borderRadius: '50%',
    backgroundColor: '#ffffff',
    flexShrink: 0,
  },
  noticeText: {
    margin: 0,
    fontSize: '10px',
    letterSpacing: '2px',
    color: '#9a9a9a',
    textTransform: 'uppercase',
    textAlign: 'center',
  },
  container: {
    maxWidth: '1400px',
    margin: '0 auto',
    padding: '64px 24px 36px',
  },
  topGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
    gap: '48px',
    paddingBottom: '56px',
    borderBottom: '1px solid #161616',
  },
  brandCol: {
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
  },
  brandLogo: {
    color: '#ffffff',
    textDecoration: 'none',
    fontSize: '20px',
    fontWeight: 600,
    letterSpacing: '6px',
    textTransform: 'uppercase',
  },
  tagline: {
    margin: 0,
    fontSize: '11px',
    lineHeight: '1.8',
    letterSpacing: '1.5px',
    color: '#888888',
    maxWidth: '300px',
  },
  contactBlock: {
    marginTop: '12px',
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
  },
  contactLink: {
    color: '#cccccc',
    textDecoration: 'none',
    fontSize: '11px',
    letterSpacing: '1.2px',
  },
  linkCol: {
    display: 'flex',
    flexDirection: 'column',
    gap: '18px',
  },
  colHeading: {
    margin: 0,
    fontSize: '10px',
    fontWeight: 600,
    letterSpacing: '2.5px',
    color: '#666666',
    textTransform: 'uppercase',
  },
  linkList: {
    listStyle: 'none',
    margin: 0,
    padding: 0,
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
  },
  linkItem: {
    margin: 0,
  },
  linkAnchor: {
    color: '#d4d4d4',
    textDecoration: 'none',
    fontSize: '11px',
    letterSpacing: '1.6px',
    textTransform: 'uppercase',
    transition: 'color 0.2s ease',
  },
  bottomBar: {
    paddingTop: '28px',
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '16px',
  },
  copyright: {
    margin: 0,
    fontSize: '10px',
    letterSpacing: '2px',
    color: '#666666',
    textTransform: 'uppercase',
  },
  editionTag: {
    fontSize: '9px',
    letterSpacing: '2.5px',
    color: '#555555',
    border: '1px solid #1c1c1c',
    padding: '5px 10px',
    textTransform: 'uppercase',
  },
};

export default Footer;
