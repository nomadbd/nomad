import React from 'react';
import { footerStyles as styles } from './footer.styles';

interface FooterSocialAndBottomProps {
  copyright: string;
}

export const FooterSocialAndBottom: React.FC<FooterSocialAndBottomProps> = ({
  copyright,
}) => {
  return <p style={styles.copyright}>{copyright}</p>;
};
