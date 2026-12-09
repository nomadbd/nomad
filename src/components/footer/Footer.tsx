import React, { useEffect, useState } from 'react';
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

const useIsDesktop = (breakpoint = 768): boolean => {
  const [isDesktop, setIsDesktop] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= breakpoint : false
  );

  useEffect(() => {
    const handleResize = () => {
      setIsDesktop(window.innerWidth >= breakpoint);
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [breakpoint]);

  return isDesktop;
};

export const Footer: React.FC = () => {
  const isDesktop = useIsDesktop(768);
  const { settings, links, policies } = useFooterData();

  const brandName = settings?.brand_name || 'NOMAD';
  const tagline = settings?.tagline || '';
  const contact = buildContactLinks(settings);
  const groupedColumns = groupFooterColumns(links);
  const socialItems = getSocialLinks(links);
  const copyright = formatCopyright(settings?.copyright_text, brandName);

  return (
    <footer style={styles.footer}>
      <div
        style={{
          ...styles.container,
          ...(isDesktop ? styles.desktopContainer : styles.mobileContainer),
        }}
      >
        <FooterBrand
          brandName={brandName}
          tagline={tagline}
          contact={contact}
        />

        <FooterColumns
          groupedColumns={groupedColumns}
          socialItems={socialItems}
          policies={policies}
          copyright={copyright}
          isDesktop={isDesktop}
        />

        {!isDesktop && <FooterSocialAndBottom copyright={copyright} />}
      </div>
    </footer>
  );
};

export default Footer;
