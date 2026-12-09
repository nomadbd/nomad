import React from 'react';
import { FooterLink } from './footer.types';
import { FooterLinkItem } from './FooterLinkItem';
import { footerStyles as styles } from './footer.styles';

interface FooterSocialAndBottomProps {
  socialItems: FooterLink[];
  copyright: string;
}

export const FooterSocialAndBottom: React.FC<FooterSocialAndBottomProps> = ({
  socialItems,
  copyright,
}) => {
  return (
    <>
      {socialItems.length > 0 && (
        <div style={styles.socialRow}>
          <span style={styles.socialLabel}>FOLLOW</span>
          <div style={styles.socialLinks}>
            {socialItems.map((item) => (
              <FooterLinkItem
                key={item.id}
                label={item.label}
                targetUrl={item.target_url}
                linkType={item.link_type}
                openInNewTab={item.open_in_new_tab}
                style={styles.socialLinkItem}
                forceExternal
              />
            ))}
          </div>
        </div>
      )}

      <div style={styles.bottomRow}>
        <p style={styles.copyright}>{copyright}</p>
        <span style={styles.storeTag}>OFFICIAL STOREFRONT</span>
      </div>
    </>
  );
};
