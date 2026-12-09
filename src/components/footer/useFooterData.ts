import { useEffect, useState } from 'react';
import { supabase } from '../../supabaseClient';
import { FooterLink, FooterSettings, PolicySummary } from './footer.types';

export const useFooterData = () => {
  const [settings, setSettings] = useState<FooterSettings | null>(null);
  const [links, setLinks] = useState<FooterLink[]>([]);
  const [policies, setPolicies] = useState<PolicySummary[]>([]);

  useEffect(() => {
    let isMounted = true;

    const loadFooterData = async () => {
      const [settingsRes, linksRes, policiesRes] = await Promise.all([
        supabase
          .from('footer_settings')
          .select('id, brand_name, tagline, copyright_text, contact_email, contact_phone')
          .eq('id', 'default')
          .maybeSingle(),
        supabase
          .from('footer_links')
          .select('*')
          .eq('is_active', true)
          .order('sort_order', { ascending: true }),
        supabase
          .from('policy_pages')
          .select('id, slug, title, sort_order')
          .eq('is_published', true)
          .neq('slug', 'ambassador-terms')
          .order('sort_order', { ascending: true }),
      ]);

      if (!isMounted) return;

      if (settingsRes.data) setSettings(settingsRes.data);
      if (linksRes.data) setLinks(linksRes.data);
      if (policiesRes.data) setPolicies(policiesRes.data);
    };

    loadFooterData();

    return () => {
      isMounted = false;
    };
  }, []);

  return { settings, links, policies };
};
