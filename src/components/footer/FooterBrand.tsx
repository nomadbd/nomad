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
  );
};
