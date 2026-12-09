import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { FooterLink, PolicySummary } from './footer.types';
import { FooterLinkItem } from './FooterLinkItem';
import { footerStyles as styles } from './footer.styles';

interface FooterColumnsProps {
  groupedColumns: Record<string, FooterLink[]>;
  socialItems: FooterLink[];
  policies: PolicySummary[];
}

export const FooterColumns: React.FC<FooterColumnsProps> = ({
  groupedColumns,
  socialItems,
  policies,
}) => {
  const [isPoliciesOpen, setIsPoliciesOpen] = useState(true);
  const columnEntries = Object.entries(groupedColumns);
  const hasAnyNavOrSocial = columnEntries.length > 0 || socialItems.length > 0;

  return (
    <>
      {hasAnyNavOrSocial && (
        <div style={styles.sectionBlock}>
          <div style={styles.columnsWrap}>
            {socialItems.length > 0 && (
              <div style={styles.groupBlock}>
                <h4 style={styles.groupTitle}>SOCIAL</h4>
                <ul style={styles.linkList}>
                  {socialItems.map((item) => (
                    <li key={item.id} style={styles.listRow}>
                      <FooterLinkItem
                        label={item.label}
                        targetUrl={item.target_url}
                        linkType={item.link_type}
                        openInNewTab={item.open_in_new_tab}
                        style={styles.linkItem}
                        forceExternal
                      />
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {columnEntries.map(([colTitle, items]) => (
              <div key={colTitle} style={styles.groupBlock}>
                <h4 style={styles.groupTitle}>{colTitle}</h4>
                <ul style={styles.linkList}>
                  {items.map((item) => (
                    <li key={item.id} style={styles.listRow}>
                      <FooterLinkItem
                        label={item.label}
                        targetUrl={item.target_url}
                        linkType={item.link_type}
                        openInNewTab={item.open_in_new_tab}
                        style={styles.linkItem}
                      />
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      )}

      {policies.length > 0 && (
        <div style={styles.sectionBlock}>
          <button
            type="button"
            onClick={() => setIsPoliciesOpen((prev) => !prev)}
            aria-expanded={isPoliciesOpen}
            style={styles.accordionBtn}
          >
            <span style={styles.sectionHeading}>POLICIES</span>
            <span style={styles.chevron}>{isPoliciesOpen ? '−' : '⌄'}</span>
          </button>

          {isPoliciesOpen && (
            <ul style={styles.linkList}>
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
          )}
        </div>
      )}
    </>
  );
};
