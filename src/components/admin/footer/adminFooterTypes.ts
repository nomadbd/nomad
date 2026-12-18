import React from 'react';

export type SubSection = 'contact' | 'link' | 'policy';

export interface FooterSettingsForm {
  id: string;
  brand_name: string;
  tagline: string;
  copyright_text: string;
  contact_email: string;
  contact_phone: string;
}

export interface FooterLinkItem {
  id?: string;
  column_title: string;
  label: string;
  link_type: string;
  target_url: string;
  open_in_new_tab: boolean;
  sort_order: number;
  is_active: boolean;
}

export interface PolicySection {
  heading: string;
  body: string;
}

export interface PolicyItem {
  id?: string;
  slug: string;
  title: string;
  subtitle: string;
  sections: PolicySection[];
  is_published: boolean;
  sort_order: number;
}

export const emptyLink: FooterLinkItem = {
  column_title: '',
  label: '',
  link_type: 'external',
  target_url: '',
  open_in_new_tab: true,
  sort_order: 0,
  is_active: true,
};

export const emptyPolicy: PolicyItem = {
  slug: '',
  title: '',
  subtitle: '',
  sections: [{ heading: '', body: '' }],
  is_published: true,
  sort_order: 0,
};

export const normalizeTargetUrl = (rawUrl: string, linkType: string): string => {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) return linkType === 'external' ? '' : '/';

  if (linkType === 'external') {
    if (/^(https?:\/\/|mailto:|tel:)/i.test(trimmed)) {
      return trimmed;
    }
    return `https://${trimmed.replace(/^\/+/, '')}`;
  }

  if (linkType === 'policy') {
    const cleanSlug = trimmed
      .replace(/^\/?policy\/?/i, '')
      .replace(/^\/+|\/+$/g, '');
    return cleanSlug ? `/policy/${cleanSlug}` : '/';
  }

  return trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
};

export const footerUi: Record<string, React.CSSProperties> = {
  wrapper: {
    padding: '16px',
    maxWidth: '720px',
    margin: '0 auto',
    color: '#ffffff',
  },
  topBar: {
    display: 'grid',
    gridTemplateColumns: 'repeat(3, 1fr)',
    gap: '8px',
    marginBottom: '16px',
  },
  navBtn: {
    padding: '10px 8px',
    fontSize: '11px',
    fontWeight: 500,
    letterSpacing: '1.4px',
    border: '1px solid #1b1b1b',
    borderRadius: '6px',
    cursor: 'pointer',
    transition: 'all 0.2s ease',
    textAlign: 'center',
  },
  toast: {
    marginBottom: '12px',
    padding: '8px 12px',
    border: '1px solid #262626',
    borderRadius: '6px',
    backgroundColor: '#0b0b0b',
    fontSize: '10px',
    letterSpacing: '1.6px',
    color: '#e5e5e5',
  },
  stack: {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
  },
  box: {
    backgroundColor: '#070707',
    border: '1px solid #181818',
    borderRadius: '8px',
    padding: '16px',
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
  },
  input: {
    width: '100%',
    boxSizing: 'border-box',
    backgroundColor: '#030303',
    border: '1px solid #1f1f1f',
    borderRadius: '6px',
    color: '#ffffff',
    padding: '11px 12px',
    fontSize: '12px',
    outline: 'none',
  },
  textarea: {
    width: '100%',
    boxSizing: 'border-box',
    backgroundColor: '#030303',
    border: '1px solid #1f1f1f',
    borderRadius: '6px',
    color: '#ffffff',
    padding: '11px 12px',
    fontSize: '12px',
    outline: 'none',
    resize: 'vertical',
  },
  secBox: {
    backgroundColor: '#050505',
    border: '1px solid #151515',
    borderRadius: '6px',
    padding: '12px',
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
  },
  row: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    flexWrap: 'wrap',
  },
  check: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    fontSize: '10px',
    letterSpacing: '1.4px',
    color: '#b3b3b3',
    cursor: 'pointer',
  },
  saveBtn: {
    marginTop: '4px',
    backgroundColor: '#ffffff',
    color: '#000000',
    border: '1px solid #ffffff',
    borderRadius: '6px',
    padding: '11px 22px',
    fontSize: '11px',
    fontWeight: 600,
    letterSpacing: '1.8px',
    cursor: 'pointer',
    alignSelf: 'flex-start',
  },
  addBtn: {
    backgroundColor: '#ffffff',
    color: '#000000',
    border: '1px solid #ffffff',
    borderRadius: '6px',
    padding: '9px 16px',
    fontSize: '10px',
    fontWeight: 600,
    letterSpacing: '1.6px',
    cursor: 'pointer',
    alignSelf: 'flex-start',
  },
  ghostBtn: {
    backgroundColor: 'transparent',
    color: '#cccccc',
    border: '1px solid #262626',
    borderRadius: '6px',
    padding: '7px 12px',
    fontSize: '10px',
    letterSpacing: '1.4px',
    cursor: 'pointer',
  },
  delBtn: {
    backgroundColor: 'transparent',
    color: '#f87171',
    border: '1px solid #381818',
    borderRadius: '6px',
    padding: '7px 12px',
    fontSize: '10px',
    letterSpacing: '1.4px',
    cursor: 'pointer',
  },
  list: {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
  },
  listRow: {
    backgroundColor: '#070707',
    border: '1px solid #161616',
    borderRadius: '8px',
    padding: '12px 14px',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: '12px',
  },
  listText: {
    display: 'flex',
    flexDirection: 'column',
    gap: '2px',
    minWidth: 0,
  },
  itemMain: {
    fontSize: '12px',
    fontWeight: 500,
    color: '#ffffff',
  },
  itemSub: {
    fontSize: '11px',
    color: '#7a7a7a',
    wordBreak: 'break-all',
  },
};
