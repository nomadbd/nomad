import React from 'react';

interface JoinFooterProps {
  onOpenPolicy: (slug: 'terms-and-conditions' | 'privacy-policy') => void;
}

export const JoinFooter: React.FC<JoinFooterProps> = ({ onOpenPolicy }) => {
  return (
    <footer style={footerStyle}>
      <div style={footerLinksContainerStyle}>
        <button
          type="button"
          onClick={() => onOpenPolicy('terms-and-conditions')}
          style={footerLinkStyle}
        >
          TERMS
        </button>
        <span style={dotStyle}>·</span>
        <button
          type="button"
          onClick={() => onOpenPolicy('privacy-policy')}
          style={footerLinkStyle}
        >
          PRIVACY
        </button>
      </div>
      <p style={copyrightStyle}>
        © 2026 NOMAD. ALL RIGHTS RESERVED.
      </p>
    </footer>
  );
};

const footerStyle: React.CSSProperties = {
  marginTop: '12px',
  paddingTop: '16px',
  borderTop: '1px solid rgba(255, 255, 255, 0.08)',
  textAlign: 'center',
  display: 'flex',
  flexDirection: 'column',
  gap: '10px',
  width: '100%',
};

const footerLinksContainerStyle: React.CSSProperties = {
  display: 'flex',
  justifyContent: 'center',
  alignItems: 'center',
  gap: '10px',
};

const footerLinkStyle: React.CSSProperties = {
  background: 'transparent',
  border: 'none',
  color: '#a1a1aa',
  fontSize: '10px',
  fontWeight: 700,
  letterSpacing: '1.8px',
  textTransform: 'uppercase',
  cursor: 'pointer',
  padding: '4px 2px',
  transition: 'color 0.2s ease',
};

const dotStyle: React.CSSProperties = {
  color: '#71717a',
  fontSize: '10px',
};

const copyrightStyle: React.CSSProperties = {
  color: '#52525b',
  fontSize: '9px',
  letterSpacing: '2px',
  margin: 0,
  fontWeight: 500,
  textTransform: 'uppercase',
};
