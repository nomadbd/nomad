import { ContactLinks, FooterLink, FooterSettings } from './footer.types';

export const normalizeExternalUrl = (rawUrl: string): string => {
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';
  if (/^(https?:\/\/|mailto:|tel:)/i.test(trimmed)) {
    return trimmed;
  }
  return `https://${trimmed.replace(/^\/+/, '')}`;
};

export const buildContactLinks = (settings: FooterSettings | null): ContactLinks => {
  const rawPhone = (settings?.contact_phone || '').trim();
  const digitsOnlyPhone = rawPhone.replace(/\D/g, '');

  // ১১ সংখ্যার '0' দিয়ে শুরু লোকাল নম্বর হলে '88' যোগ করা হয়; অন্যথায় ডিজিট ব্যবহার করা হয়
  const whatsappPhone =
    digitsOnlyPhone.startsWith('0') && digitsOnlyPhone.length === 11
      ? `88${digitsOnlyPhone}`
      : digitsOnlyPhone;

  const callHref = rawPhone ? `tel:${rawPhone.replace(/\s+/g, '')}` : '';
  const whatsappHref = whatsappPhone ? `https://wa.me/${whatsappPhone}` : '';
  const emailHref = settings?.contact_email
    ? `mailto:${settings.contact_email.trim()}`
    : '';

  return {
    callHref,
    whatsappHref,
    emailHref,
    hasContactActions: Boolean(callHref || whatsappHref || emailHref),
  };
};

export const formatCopyright = (
  copyrightText: string | undefined,
  brandName: string
): string => {
  const year = new Date().getFullYear().toString();
  const template =
    copyrightText || `© ${year} ${brandName}. ALL RIGHTS RESERVED.`;
  return template.replace('{YEAR}', year);
};

export const groupFooterColumns = (
  links: FooterLink[]
): Record<string, FooterLink[]> => {
  const navItems = links.filter(
    (item) => item.column_title.trim().toUpperCase() !== 'SOCIAL'
  );

  return navItems.reduce<Record<string, FooterLink[]>>((acc, item) => {
    const key = (item.column_title || 'LINKS').trim().toUpperCase();
    if (!acc[key]) acc[key] = [];
    acc[key].push(item);
    return acc;
  }, {});
};

export const getSocialLinks = (links: FooterLink[]): FooterLink[] =>
  links.filter((item) => item.column_title.trim().toUpperCase() === 'SOCIAL');
