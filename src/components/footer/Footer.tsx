import React from 'react';
import { useFooterData } from './useFooterData';
import {
  buildContactLinks,
  formatCopyright,
  getSocialLinks,
  groupFooterColumns,
} from './footer.utils';
import { FooterBrand } from './FooterBrand';
import { FooterColumns } from './FooterColumns';
import { FooterSocialAndBottom } from './FooterSocialAndBottom';
import { footerStyles as styles } from './footer.styles';

export const Footer: React.FC = () => {
  const { settings, links, policies } = useFooterData();

  const brandName = settings?.brand_name || 'NOMAD';
  const tagline = settings?.tagline || '';
  const contact = buildContactLinks(settings);
  const groupedColumns = groupFooterColumns(links);
  const socialItems = getSocialLinks(links);
  const copyright = formatCopyright(settings?.copyright_text, brandName);

  return (
    <footer style={styles.footer}>
      <div style={styles.container}>
        <div style={styles.mainLayout}>
          <FooterBrand
            brandName={brandName}
            tagline={tagline}
            contact={contact}
          />
          <FooterColumns
            groupedColumns={groupedColumns}
            policies={policies}
          />
        </div>

        <FooterSocialAndBottom
          socialItems={socialItems}
          copyright={copyright}
        />
      </div>
    </footer>
  );
};

export default Footer;
