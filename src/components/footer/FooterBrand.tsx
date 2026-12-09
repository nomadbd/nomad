import React from 'react';
import { Link } from 'react-router-dom';
import { ContactLinks } from './footer.types';
import { footerStyles as styles } from './footer.styles';

interface FooterBrandProps {
  brandName: string;
  tagline: string;
  contact: ContactLinks;
}

export const FooterBrand: React.FC<FooterBrandProps> = ({
  brandName,
  tagline,
  contact,
}) => {
  const { callHref, whatsappHref, emailHref, hasContactActions } = contact;

  return (
    <div style={styles.brandColumn}>
      <div style={styles.brandHeader}>
        <Link to="/" style={styles.brandTitle}>
          {brandName}
        </Link>
        {tagline && <p style={styles.brandStatement}>{tagline}</p>}
      </div>

      {hasContactActions && (
        <div style={styles.sectionBlock}>
          <span style={styles.sectionHeading}>CONTACT</span>
          <div style={styles.inlineLinks}>
            {callHref && (
              <a href={callHref} style={styles.actionLink}>
                Call
              </a>
            )}
            {whatsappHref && (
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                style={styles.actionLink}
              >
                WhatsApp
              </a>
            )}
            {emailHref && (
              <a href={emailHref} style={styles.actionLink}>
                Email
              </a>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
