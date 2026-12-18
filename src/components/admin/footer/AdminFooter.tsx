import React, { useEffect, useState } from 'react';
import { supabase } from '@/supabaseClient';
import {
  FooterLinkItem,
  FooterSettingsForm,
  PolicyItem,
  SubSection,
  emptyLink,
  emptyPolicy,
  footerUi as ui,
  normalizeTargetUrl,
} from './adminFooterTypes';
import { AdminFooterErrorBoundary } from './AdminFooterErrorBoundary';
import { AdminFooterContactTab } from './AdminFooterContactTab';
import { AdminFooterLinksTab } from './AdminFooterLinksTab';
import { AdminFooterPoliciesTab } from './AdminFooterPoliciesTab';

export const AdminFooter: React.FC = () => {
  const [subTab, setSubTab] = useState<SubSection>('contact');
  const [statusMsg, setStatusMsg] = useState<string>('');
  const [saving, setSaving] = useState<boolean>(false);

  const [dbSettings, setDbSettings] = useState<FooterSettingsForm>({
    id: 'default',
    brand_name: 'NOMAD',
    tagline: '',
    copyright_text: '© {YEAR} NOMAD. ALL RIGHTS RESERVED.',
    contact_email: '',
    contact_phone: '',
  });

  const [settingsDraft, setSettingsDraft] = useState<FooterSettingsForm>({
    id: 'default',
    brand_name: '',
    tagline: '',
    copyright_text: '',
    contact_email: '',
    contact_phone: '',
  });

  const [links, setLinks] = useState<FooterLinkItem[]>([]);
  const [editingLink, setEditingLink] = useState<FooterLinkItem | null>(null);

  const [policies, setPolicies] = useState<PolicyItem[]>([]);
  const [editingPolicy, setEditingPolicy] = useState<PolicyItem | null>(null);

  const notify = (msg: string) => {
    setStatusMsg(msg);
    setTimeout(() => setStatusMsg(''), 2500);
  };

  const fetchAll = async () => {
    const [settingsRes, linksRes, policiesRes] = await Promise.all([
      supabase
        .from('footer_settings')
        .select('id, brand_name, tagline, copyright_text, contact_email, contact_phone')
        .eq('id', 'default')
        .maybeSingle(),
      supabase
        .from('footer_links')
        .select('*')
        .order('sort_order', { ascending: true }),
      supabase
        .from('policy_pages')
        .select('*')
        .order('sort_order', { ascending: true }),
    ]);

    if (settingsRes.data) {
      const loaded: FooterSettingsForm = {
        id: settingsRes.data.id || 'default',
        brand_name: settingsRes.data.brand_name ?? 'NOMAD',
        tagline: settingsRes.data.tagline ?? '',
        copyright_text:
          settingsRes.data.copyright_text ?? '© {YEAR} NOMAD. ALL RIGHTS RESERVED.',
        contact_email: settingsRes.data.contact_email ?? '',
        contact_phone: settingsRes.data.contact_phone ?? '',
      };
      setDbSettings(loaded);
      setSettingsDraft({
        id: 'default',
        brand_name: '',
        tagline: '',
        copyright_text: '',
        contact_email: '',
        contact_phone: '',
      });
    }

    if (linksRes.data) setLinks(linksRes.data);
    if (policiesRes.data) setPolicies(policiesRes.data);
  };

  useEffect(() => {
    fetchAll();
  }, []);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    const {
      data: { user },
    } = await supabase.auth.getUser();

    const finalBrand = settingsDraft.brand_name.trim() || dbSettings.brand_name;
    const finalTagline = settingsDraft.tagline.trim() || dbSettings.tagline;
    const finalCopyright =
      settingsDraft.copyright_text.trim() || dbSettings.copyright_text;
    const finalEmail =
      settingsDraft.contact_email.trim() || dbSettings.contact_email;
    const finalPhone =
      settingsDraft.contact_phone.trim() || dbSettings.contact_phone;

    const { error } = await supabase.from('footer_settings').upsert({
      id: 'default',
      brand_name: finalBrand,
      tagline: finalTagline,
      copyright_text: finalCopyright,
      contact_email: finalEmail,
      contact_phone: finalPhone,
      updated_at: new Date().toISOString(),
      updated_by: user?.id || null,
    });

    setSaving(false);
    if (error) {
      notify(error.message);
    } else {
      await fetchAll();
      notify('SAVED');
    }
  };

  const openLinkEditor = (item?: FooterLinkItem) => {
    if (item) {
      setEditingLink({
        ...item,
        column_title: '',
        label: '',
        target_url: '',
      });
    } else {
      setEditingLink({ ...emptyLink });
    }
  };

  const handleSaveLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingLink) return;

    const existing = editingLink.id
      ? links.find((l) => l.id === editingLink.id)
      : undefined;

    const finalColumn =
      editingLink.column_title.trim().toUpperCase() ||
      existing?.column_title ||
      'SOCIAL';
    const finalLabel = editingLink.label.trim() || existing?.label || '';
    const rawTarget = editingLink.target_url.trim() || existing?.target_url || '';

    if (!finalLabel) return;
    setSaving(true);

    const normalizedUrl = normalizeTargetUrl(rawTarget, editingLink.link_type);

    const payload = {
      column_title: finalColumn,
      label: finalLabel,
      link_type: editingLink.link_type,
      target_url: normalizedUrl,
      visibility: 'all',
      open_in_new_tab: editingLink.open_in_new_tab,
      sort_order: Number(editingLink.sort_order) || 0,
      is_active: editingLink.is_active,
      updated_at: new Date().toISOString(),
    };

    const { error } = editingLink.id
      ? await supabase
          .from('footer_links')
          .update(payload)
          .eq('id', editingLink.id)
      : await supabase.from('footer_links').insert(payload);

    setSaving(false);
    if (error) {
      notify(error.message);
    } else {
      setEditingLink(null);
      await fetchAll();
      notify('SAVED');
    }
  };

  const handleDeleteLink = async (id?: string) => {
    if (!id) return;
    const { error } = await supabase.from('footer_links').delete().eq('id', id);
    if (error) {
      notify(error.message);
    } else {
      await fetchAll();
      notify('DELETED');
    }
  };

  const openPolicyEditor = (item?: PolicyItem) => {
    if (item) {
      setEditingPolicy({
        ...item,
        title: '',
        slug: '',
        subtitle: '',
        sections: (item.sections || []).map(() => ({
          heading: '',
          body: '',
        })),
      });
    } else {
      setEditingPolicy({ ...emptyPolicy });
    }
  };

  const handleSavePolicy = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPolicy) return;

    const existing = editingPolicy.id
      ? policies.find((p) => p.id === editingPolicy.id)
      : undefined;

    const finalTitle = (
      editingPolicy.title.trim() ||
      existing?.title ||
      ''
    ).toUpperCase();

    if (!finalTitle) return;
    setSaving(true);

    const {
      data: { user },
    } = await supabase.auth.getUser();

    const rawSlug =
      editingPolicy.slug.trim() || existing?.slug || finalTitle.toLowerCase();

    const cleanSlug = rawSlug
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');

    const finalSubtitle =
      editingPolicy.subtitle.trim() || existing?.subtitle || '';

    const finalSections = editingPolicy.sections.map((sec, idx) => {
      const prevSec = existing?.sections?.[idx];
      return {
        heading: (sec.heading.trim() || prevSec?.heading || '').toUpperCase(),
        body: sec.body.trim() || prevSec?.body || '',
      };
    });

    const payload = {
      slug: cleanSlug,
      title: finalTitle,
      subtitle: finalSubtitle,
      sections: finalSections,
      is_published: editingPolicy.is_published,
      sort_order: Number(editingPolicy.sort_order) || 0,
      updated_at: new Date().toISOString(),
      updated_by: user?.id || null,
    };

    const { error } = editingPolicy.id
      ? await supabase
          .from('policy_pages')
          .update(payload)
          .eq('id', editingPolicy.id)
      : await supabase.from('policy_pages').insert(payload);

    setSaving(false);
    if (error) {
      notify(error.message);
    } else {
      setEditingPolicy(null);
      await fetchAll();
      notify('SAVED');
    }
  };

  const handleDeletePolicy = async (id?: string) => {
    if (!id) return;
    const { error } = await supabase.from('policy_pages').delete().eq('id', id);
    if (error) {
      notify(error.message);
    } else {
      await fetchAll();
      notify('DELETED');
    }
  };

  const activeEditingLinkOriginal = editingLink?.id
    ? links.find((l) => l.id === editingLink.id)
    : undefined;

  const activeEditingPolicyOriginal = editingPolicy?.id
    ? policies.find((p) => p.id === editingPolicy.id)
    : undefined;

  return (
    <AdminFooterErrorBoundary
      fallbackTitle="ADMIN FOOTER ERROR"
      onReset={fetchAll}
    >
      <div style={ui.wrapper}>
        <div style={ui.topBar}>
          <button
            type="button"
            onClick={() => setSubTab('contact')}
            style={{
              ...ui.navBtn,
              backgroundColor: subTab === 'contact' ? '#ffffff' : '#060606',
              color: subTab === 'contact' ? '#000000' : '#888888',
              borderColor: subTab === 'contact' ? '#ffffff' : '#1b1b1b',
            }}
          >
            Contact
          </button>

          <button
            type="button"
            onClick={() => setSubTab('link')}
            style={{
              ...ui.navBtn,
              backgroundColor: subTab === 'link' ? '#ffffff' : '#060606',
              color: subTab === 'link' ? '#000000' : '#888888',
              borderColor: subTab === 'link' ? '#ffffff' : '#1b1b1b',
            }}
          >
            Link
          </button>

          <button
            type="button"
            onClick={() => setSubTab('policy')}
            style={{
              ...ui.navBtn,
              backgroundColor: subTab === 'policy' ? '#ffffff' : '#060606',
              color: subTab === 'policy' ? '#000000' : '#888888',
              borderColor: subTab === 'policy' ? '#ffffff' : '#1b1b1b',
            }}
          >
            Policy
          </button>
        </div>

        {statusMsg && <div style={ui.toast}>{statusMsg}</div>}

        {subTab === 'contact' && (
          <AdminFooterContactTab
            dbSettings={dbSettings}
            settingsDraft={settingsDraft}
            saving={saving}
            onChangeDraft={setSettingsDraft}
            onSubmit={handleSaveSettings}
          />
        )}

        {subTab === 'link' && (
          <AdminFooterLinksTab
            links={links}
            editingLink={editingLink}
            activeEditingLinkOriginal={activeEditingLinkOriginal}
            saving={saving}
            onOpenEditor={openLinkEditor}
            onChangeEditing={setEditingLink}
            onSave={handleSaveLink}
            onDelete={handleDeleteLink}
          />
        )}

        {subTab === 'policy' && (
          <AdminFooterPoliciesTab
            policies={policies}
            editingPolicy={editingPolicy}
            activeEditingPolicyOriginal={activeEditingPolicyOriginal}
            saving={saving}
            onOpenEditor={openPolicyEditor}
            onChangeEditing={setEditingPolicy}
            onSave={handleSavePolicy}
            onDelete={handleDeletePolicy}
          />
        )}
      </div>
    </AdminFooterErrorBoundary>
  );
};

export default AdminFooter;
