import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { FooterLink, PolicySummary } from './footer.types';
import { FooterLinkItem } from './FooterLinkItem';
import { footerStyles as styles } from './footer.styles';

interface FooterColumnsProps {
  groupedColumns: Record<string, FooterLink[]>;
  policies: PolicySummary[];
}

export const FooterColumns: React.FC<FooterColumnsProps> = ({
  groupedColumns,
  policies,
}) => {
  const [isPoliciesOpen, setIsPoliciesOpen] = useState(true);

  return (
    <div style={styles.columnsPane}>
      {Object.entries(groupedColumns).map(([colTitle, items]) => (
        <div key={colTitle} style={styles.columnBlock}>
          <h4 style={styles.columnHeading}>{colTitle}</h4>
          <ul style={styles.twoColList}>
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

      {policies.length > 0 && (
        <div style={styles.columnBlock}>
          <button
            type="button"
            onClick={() => setIsPoliciesOpen((prev) => !prev)}
            aria-expanded={isPoliciesOpen}
            style={styles.accordionBtn}
          >
            <span style={styles.columnHeading}>LEGAL & POLICIES</span>
            <span style={styles.chevron}>{isPoliciesOpen ? '−' : '⌄'}</span>
          </button>

          {isPoliciesOpen && (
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
          )}
        </div>
      )}
    </div>
  );
};
