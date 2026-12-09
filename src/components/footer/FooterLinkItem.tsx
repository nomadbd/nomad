import React from 'react';
import { Link } from 'react-router-dom';
import { normalizeExternalUrl } from './footer.utils';

interface FooterLinkItemProps {
  label: string;
  targetUrl: string;
  linkType: string;
  openInNewTab: boolean;
  style?: React.CSSProperties;
  forceExternal?: boolean;
}

export const FooterLinkItem: React.FC<FooterLinkItemProps> = ({
  label,
  targetUrl,
  linkType,
  openInNewTab,
  style,
  forceExternal = false,
}) => {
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
        style={style}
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
      style={style}
    >
      {label}
    </a>
  );
};
