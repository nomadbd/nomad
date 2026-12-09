import React, { useEffect, useState } from 'react';
import { supabase } from '@/supabaseClient';

type SubSection = 'settings' | 'links' | 'policies';

interface FooterSettingsForm {
  id: string;
  brand_name: string;
  tagline: string;
  copyright_text: string;
  contact_email: string;
  contact_phone: string;
  ambassador_notice: string;
  main_store_notice: string;
}

interface FooterLinkItem {
  id?: string;
  column_title: string;
  label: string;
  link_type: string;
  target_url: string;
  visibility: string;
  open_in_new_tab: boolean;
  sort_order: number;
  is_active: boolean;
}

interface PolicySection {
  heading: string;
  body: string;
}

interface PolicyItem {
  id?: string;
  slug: string;
  title: string;
  subtitle: string;
  background_color: string;
  text_color: string;
  accent_color: string;
  font_family: string;
  sections: PolicySection[];
  is_published: boolean;
  sort_order: number;
}

const emptyLink: FooterLinkItem = {
  column_title: 'CLIENT SERVICES',
  label: '',
  link_type: 'internal',
  target_url: '/',
  visibility: 'all',
  open_in_new_tab: false,
  sort_order: 0,
  is_active: true,
};

const emptyPolicy: PolicyItem = {
  slug: '',
  title: '',
  subtitle: '',
  background_color: '#000000',
  text_color: '#e5e5e5',
  accent_color: '#ffffff',
  font_family: 'inherit',
  sections: [{ heading: 'OVERVIEW', body: '' }],
  is_published: true,
  sort_order: 0,
};

const normalizeTargetUrl = (rawUrl: string, linkType: string): string => {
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

export const AdminFooter: React.FC = () => {
  const [subTab, setSubTab] = useState<SubSection>('settings');
  const [statusMsg, setStatusMsg] = useState<string>('');
  const [saving, setSaving] = useState<boolean>(false);

  const [settings, setSettings] = useState<FooterSettingsForm>({
    id: 'default',
    brand_name: 'NOMAD',
    tagline: '',
    copyright_text: '© {YEAR} NOMAD. ALL RIGHTS RESERVED.',
    contact_email: '',
    contact_phone: '',
    ambassador_notice: '',
    main_store_notice: '',
  });

  const [links, setLinks] = useState<FooterLinkItem[]>([]);
  const [editingLink, setEditingLink] = useState<FooterLinkItem | null>(null);

  const [policies, setPolicies] = useState<PolicyItem[]>([]);
  const [editingPolicy, setEditingPolicy] = useState<PolicyItem | null>(null);

  const notify = (msg: string) => {
    setStatusMsg(msg);
    setTimeout(() => setStatusMsg(''), 3500);
  };

  const fetchAll = async () => {
    const [settingsRes, linksRes, policiesRes] = await Promise.all([
      supabase
        .from('footer_settings')
        .select('*')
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
      setSettings({
        id: settingsRes.data.id || 'default',
        brand_name: settingsRes.data.brand_name ?? 'NOMAD',
        tagline: settingsRes.data.tagline ?? '',
        copyright_text:
          settingsRes.data.copyright_text ?? '© {YEAR} NOMAD. ALL RIGHTS RESERVED.',
        contact_email: settingsRes.data.contact_email ?? '',
        contact_phone: settingsRes.data.contact_phone ?? '',
        ambassador_notice: settingsRes.data.ambassador_notice ?? '',
        main_store_notice: settingsRes.data.main_store_notice ?? '',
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

    const { error } = await supabase.from('footer_settings').upsert({
      ...settings,
      id: 'default',
      updated_at: new Date().toISOString(),
      updated_by: user?.id || null,
    });

    setSaving(false);
    if (error) {
      notify(`ERROR: ${error.message}`);
    } else {
      notify('FOOTER SETTINGS SAVED');
    }
  };

  const handleSaveLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingLink || !editingLink.label.trim()) return;
    setSaving(true);

    const normalizedUrl = normalizeTargetUrl(
      editingLink.target_url,
      editingLink.link_type
    );

    const payload = {
      column_title: editingLink.column_title.trim().toUpperCase(),
      label: editingLink.label.trim(),
      link_type: editingLink.link_type,
      target_url: normalizedUrl,
      visibility: editingLink.visibility,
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
      notify(`ERROR: ${error.message}`);
    } else {
      setEditingLink(null);
      await fetchAll();
      notify('FOOTER LINK SAVED');
    }
  };

  const handleDeleteLink = async (id?: string) => {
    if (!id) return;
    const { error } = await supabase.from('footer_links').delete().eq('id', id);
    if (error) {
      notify(`ERROR: ${error.message}`);
    } else {
      await fetchAll();
      notify('LINK DELETED');
    }
  };

  const handleSavePolicy = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPolicy || !editingPolicy.title.trim()) return;
    setSaving(true);

    const {
      data: { user },
    } = await supabase.auth.getUser();

    const cleanSlug = (editingPolicy.slug || editingPolicy.title)
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');

    const payload = {
      slug: cleanSlug,
      title: editingPolicy.title.trim().toUpperCase(),
      subtitle: editingPolicy.subtitle.trim(),
      background_color: editingPolicy.background_color || '#000000',
      text_color: editingPolicy.text_color || '#e5e5e5',
      accent_color: editingPolicy.accent_color || '#ffffff',
      font_family: editingPolicy.font_family || 'inherit',
      sections: editingPolicy.sections,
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
      notify(`ERROR: ${error.message}`);
    } else {
      setEditingPolicy(null);
      await fetchAll();
      notify('POLICY PAGE SAVED');
    }
  };

  const handleDeletePolicy = async (id?: string) => {
    if (!id) return;
    const { error } = await supabase.from('policy_pages').delete().eq('id', id);
    if (error) {
      notify(`ERROR: ${error.message}`);
    } else {
      await fetchAll();
      notify('POLICY DELETED');
    }
  };

  return (
    <div style={ui.wrapper}>
      <div style={ui.topHeader}>
        <div>
          <h2 style={ui.heading}>FOOTER & LEGAL ARCHITECTURE</h2>
          <p style={ui.subHeading}>
            CONTROL BRAND IDENTITY, STOREFRONT NOTICES, LINKS, AND LEGAL POLICIES
          </p>
        </div>

        {statusMsg && <div style={ui.toast}>{statusMsg}</div>}
      </div>

      <div style={ui.tabBar}>
        <button
          type="button"
          onClick={() => setSubTab('settings')}
          style={{
            ...ui.tabBtn,
            borderColor: subTab === 'settings' ? '#ffffff' : '#1f1f1f',
            color: subTab === 'settings' ? '#ffffff' : '#777777',
          }}
        >
          BRAND & NOTICES
        </button>
        <button
          type="button"
          onClick={() => setSubTab('links')}
          style={{
            ...ui.tabBtn,
            borderColor: subTab === 'links' ? '#ffffff' : '#1f1f1f',
            color: subTab === 'links' ? '#ffffff' : '#777777',
          }}
        >
          NAVIGATION LINKS ({links.length})
        </button>
        <button
          type="button"
          onClick={() => setSubTab('policies')}
          style={{
            ...ui.tabBtn,
            borderColor: subTab === 'policies' ? '#ffffff' : '#1f1f1f',
            color: subTab === 'policies' ? '#ffffff' : '#777777',
          }}
        >
          POLICY PAGES ({policies.length})
        </button>
      </div>

      {subTab === 'settings' && (
        <form onSubmit={handleSaveSettings} style={ui.card}>
          <div style={ui.grid2}>
            <div style={ui.field}>
              <label style={ui.label}>BRAND NAME</label>
              <input
                style={ui.input}
                value={settings.brand_name}
                onChange={(e) =>
                  setSettings({ ...settings, brand_name: e.target.value })
                }
                required
              />
            </div>

            <div style={ui.field}>
              <label style={ui.label}>COPYRIGHT TEXT (USE {'{YEAR}'})</label>
              <input
                style={ui.input}
                value={settings.copyright_text}
                onChange={(e) =>
                  setSettings({ ...settings, copyright_text: e.target.value })
                }
              />
            </div>

            <div style={ui.field}>
              <label style={ui.label}>CONCIERGE EMAIL</label>
              <input
                style={ui.input}
                type="email"
                placeholder="concierge@nomad.com"
                value={settings.contact_email}
                onChange={(e) =>
                  setSettings({ ...settings, contact_email: e.target.value })
                }
              />
            </div>

            <div style={ui.field}>
              <label style={ui.label}>CONCIERGE PHONE</label>
              <input
                style={ui.input}
                placeholder="+880 1XXX-XXXXXX"
                value={settings.contact_phone}
                onChange={(e) =>
                  setSettings({ ...settings, contact_phone: e.target.value })
                }
              />
            </div>
          </div>

          <div style={ui.field}>
            <label style={ui.label}>BRAND TAGLINE</label>
            <input
              style={ui.input}
              value={settings.tagline}
              onChange={(e) =>
                setSettings({ ...settings, tagline: e.target.value })
              }
            />
          </div>

          <div style={ui.field}>
            <label style={ui.label}>MAIN STOREFRONT NOTICE BANNER</label>
            <textarea
              style={ui.textarea}
              rows={2}
              value={settings.main_store_notice}
              onChange={(e) =>
                setSettings({ ...settings, main_store_notice: e.target.value })
              }
            />
          </div>

          <div style={ui.field}>
            <label style={ui.label}>AMBASSADOR STOREFRONT NOTICE BANNER</label>
            <textarea
              style={ui.textarea}
              rows={2}
              value={settings.ambassador_notice}
              onChange={(e) =>
                setSettings({ ...settings, ambassador_notice: e.target.value })
              }
            />
          </div>

          <button type="submit" disabled={saving} style={ui.primaryBtn}>
            {saving ? 'SAVING...' : 'SAVE SETTINGS'}
          </button>
        </form>
      )}

      {subTab === 'links' && (
        <div style={ui.sectionStack}>
          <div style={ui.actionRow}>
            <button
              type="button"
              onClick={() => setEditingLink({ ...emptyLink })}
              style={ui.primaryBtn}
            >
              + ADD FOOTER LINK
            </button>
          </div>

          {editingLink && (
            <form onSubmit={handleSaveLink} style={ui.card}>
              <h3 style={ui.formTitle}>
                {editingLink.id ? 'EDIT FOOTER LINK' : 'NEW FOOTER LINK'}
              </h3>

              <div style={ui.grid2}>
                <div style={ui.field}>
                  <label style={ui.label}>COLUMN GROUP TITLE</label>
                  <input
                    style={ui.input}
                    placeholder="CLIENT SERVICES / HOUSE / SOCIAL"
                    value={editingLink.column_title}
                    onChange={(e) =>
                      setEditingLink({
                        ...editingLink,
                        column_title: e.target.value,
                      })
                    }
                    required
                  />
                </div>

                <div style={ui.field}>
                  <label style={ui.label}>LINK LABEL</label>
                  <input
                    style={ui.input}
                    placeholder="FACEBOOK / INSTAGRAM / TRACK ORDER"
                    value={editingLink.label}
                    onChange={(e) =>
                      setEditingLink({ ...editingLink, label: e.target.value })
                    }
                    required
                  />
                </div>

                <div style={ui.field}>
                  <label style={ui.label}>LINK TYPE</label>
                  <select
                    style={ui.input}
                    value={editingLink.link_type}
                    onChange={(e) => {
                      const nextType = e.target.value;
                      setEditingLink({
                        ...editingLink,
                        link_type: nextType,
                        open_in_new_tab:
                          nextType === 'external' ? true : editingLink.open_in_new_tab,
                      });
                    }}
                  >
                    <option value="internal">INTERNAL PATH</option>
                    <option value="external">EXTERNAL URL</option>
                    <option value="policy">POLICY SLUG</option>
                  </select>
                </div>

                <div style={ui.field}>
                  <label style={ui.label}>TARGET URL</label>
                  <input
                    style={ui.input}
                    placeholder="/contact or https://www.facebook.com/nomadbysh"
                    value={editingLink.target_url}
                    onChange={(e) =>
                      setEditingLink({
                        ...editingLink,
                        target_url: e.target.value,
                      })
                    }
                    required
                  />
                </div>

                <div style={ui.field}>
                  <label style={ui.label}>STORE VISIBILITY</label>
                  <select
                    style={ui.input}
                    value={editingLink.visibility}
                    onChange={(e) =>
                      setEditingLink({
                        ...editingLink,
                        visibility: e.target.value,
                      })
                    }
                  >
                    <option value="all">ALL STOREFRONTS</option>
                    <option value="main">MAIN STORE ONLY</option>
                    <option value="ambassador">AMBASSADOR STORE ONLY</option>
                  </select>
                </div>

                <div style={ui.field}>
                  <label style={ui.label}>SORT ORDER</label>
                  <input
                    style={ui.input}
                    type="number"
                    value={editingLink.sort_order}
                    onChange={(e) =>
                      setEditingLink({
                        ...editingLink,
                        sort_order: Number(e.target.value),
                      })
                    }
                  />
                </div>
              </div>

              <div style={ui.checkboxRow}>
                <label style={ui.checkLabel}>
                  <input
                    type="checkbox"
                    checked={editingLink.open_in_new_tab}
                    onChange={(e) =>
                      setEditingLink({
                        ...editingLink,
                        open_in_new_tab: e.target.checked,
                      })
                    }
                  />
                  OPEN IN NEW TAB
                </label>

                <label style={ui.checkLabel}>
                  <input
                    type="checkbox"
                    checked={editingLink.is_active}
                    onChange={(e) =>
                      setEditingLink({
                        ...editingLink,
                        is_active: e.target.checked,
                      })
                    }
                  />
                  ACTIVE
                </label>
              </div>

              <div style={ui.btnGroup}>
                <button type="submit" disabled={saving} style={ui.primaryBtn}>
                  {saving ? 'SAVING...' : 'SAVE LINK'}
                </button>
                <button
                  type="button"
                  onClick={() => setEditingLink(null)}
                  style={ui.secondaryBtn}
                >
                  CANCEL
                </button>
              </div>
            </form>
          )}

          <div style={ui.listGrid}>
            {links.map((item) => (
              <div key={item.id} style={ui.listCard}>
                <div>
                  <span style={ui.badge}>
                    {item.column_title} • {item.visibility.toUpperCase()}
                  </span>
                  <h4 style={ui.itemTitle}>{item.label}</h4>
                  <p style={ui.itemMeta}>{item.target_url}</p>
                </div>
                <div style={ui.btnGroup}>
                  <button
                    type="button"
                    onClick={() => setEditingLink(item)}
                    style={ui.secondaryBtn}
                  >
                    EDIT
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteLink(item.id)}
                    style={ui.dangerBtn}
                  >
                    DELETE
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {subTab === 'policies' && (
        <div style={ui.sectionStack}>
          <div style={ui.actionRow}>
            <button
              type="button"
              onClick={() => setEditingPolicy({ ...emptyPolicy })}
              style={ui.primaryBtn}
            >
              + CREATE POLICY PAGE
            </button>
          </div>

          {editingPolicy && (
            <form onSubmit={handleSavePolicy} style={ui.card}>
              <h3 style={ui.formTitle}>
                {editingPolicy.id ? 'EDIT POLICY PAGE' : 'NEW POLICY PAGE'}
              </h3>

              <div style={ui.grid2}>
                <div style={ui.field}>
                  <label style={ui.label}>PAGE TITLE</label>
                  <input
                    style={ui.input}
                    placeholder="PRIVACY POLICY"
                    value={editingPolicy.title}
                    onChange={(e) =>
                      setEditingPolicy({
                        ...editingPolicy,
                        title: e.target.value,
                      })
                    }
                    required
                  />
                </div>

                <div style={ui.field}>
                  <label style={ui.label}>URL SLUG (/policy/slug)</label>
                  <input
                    style={ui.input}
                    placeholder="privacy-policy"
                    value={editingPolicy.slug}
                    onChange={(e) =>
                      setEditingPolicy({
                        ...editingPolicy,
                        slug: e.target.value,
                      })
                    }
                    required
                  />
                </div>

                <div style={ui.field}>
                  <label style={ui.label}>SORT ORDER</label>
                  <input
                    style={ui.input}
                    type="number"
                    value={editingPolicy.sort_order}
                    onChange={(e) =>
                      setEditingPolicy({
                        ...editingPolicy,
                        sort_order: Number(e.target.value),
                      })
                    }
                  />
                </div>

                <div style={ui.field}>
                  <label style={ui.label}>FONT FAMILY</label>
                  <input
                    style={ui.input}
                    value={editingPolicy.font_family}
                    onChange={(e) =>
                      setEditingPolicy({
                        ...editingPolicy,
                        font_family: e.target.value,
                      })
                    }
                  />
                </div>
              </div>

              <div style={ui.field}>
                <label style={ui.label}>SUBTITLE</label>
                <input
                  style={ui.input}
                  value={editingPolicy.subtitle}
                  onChange={(e) =>
                    setEditingPolicy({
                      ...editingPolicy,
                      subtitle: e.target.value,
                    })
                  }
                />
              </div>

              <div style={ui.grid3}>
                <div style={ui.field}>
                  <label style={ui.label}>BACKGROUND COLOR</label>
                  <input
                    style={ui.input}
                    value={editingPolicy.background_color}
                    onChange={(e) =>
                      setEditingPolicy({
                        ...editingPolicy,
                        background_color: e.target.value,
                      })
                    }
                  />
                </div>
                <div style={ui.field}>
                  <label style={ui.label}>TEXT COLOR</label>
                  <input
                    style={ui.input}
                    value={editingPolicy.text_color}
                    onChange={(e) =>
                      setEditingPolicy({
                        ...editingPolicy,
                        text_color: e.target.value,
                      })
                    }
                  />
                </div>
                <div style={ui.field}>
                  <label style={ui.label}>ACCENT COLOR</label>
                  <input
                    style={ui.input}
                    value={editingPolicy.accent_color}
                    onChange={(e) =>
                      setEditingPolicy({
                        ...editingPolicy,
                        accent_color: e.target.value,
                      })
                    }
                  />
                </div>
              </div>

              <div style={ui.sectionEditor}>
                <div style={ui.actionRow}>
                  <label style={ui.label}>DOCUMENT SECTIONS</label>
                  <button
                    type="button"
                    style={ui.secondaryBtn}
                    onClick={() =>
                      setEditingPolicy({
                        ...editingPolicy,
                        sections: [
                          ...editingPolicy.sections,
                          { heading: '', body: '' },
                        ],
                      })
                    }
                  >
                    + ADD SECTION
                  </button>
                </div>

                {editingPolicy.sections.map((sec, index) => (
                  <div key={index} style={ui.subBox}>
                    <div style={ui.actionRow}>
                      <span style={ui.badge}>SECTION {index + 1}</span>
                      {editingPolicy.sections.length > 1 && (
                        <button
                          type="button"
                          style={ui.dangerBtn}
                          onClick={() =>
                            setEditingPolicy({
                              ...editingPolicy,
                              sections: editingPolicy.sections.filter(
                                (_, i) => i !== index
                              ),
                            })
                          }
                        >
                          REMOVE
                        </button>
                      )}
                    </div>
                    <input
                      style={ui.input}
                      placeholder="SECTION HEADING"
                      value={sec.heading}
                      onChange={(e) => {
                        const updated = [...editingPolicy.sections];
                        updated[index] = {
                          ...updated[index],
                          heading: e.target.value,
                        };
                        setEditingPolicy({
                          ...editingPolicy,
                          sections: updated,
                        });
                      }}
                    />
                    <textarea
                      style={ui.textarea}
                      rows={3}
                      placeholder="SECTION CONTENT"
                      value={sec.body}
                      onChange={(e) => {
                        const updated = [...editingPolicy.sections];
                        updated[index] = {
                          ...updated[index],
                          body: e.target.value,
                        };
                        setEditingPolicy({
                          ...editingPolicy,
                          sections: updated,
                        });
                      }}
                    />
                  </div>
                ))}
              </div>

              <label style={ui.checkLabel}>
                <input
                  type="checkbox"
                  checked={editingPolicy.is_published}
                  onChange={(e) =>
                    setEditingPolicy({
                      ...editingPolicy,
                      is_published: e.target.checked,
                    })
                  }
                />
                PUBLISHED IN FOOTER
              </label>

              <div style={ui.btnGroup}>
                <button type="submit" disabled={saving} style={ui.primaryBtn}>
                  {saving ? 'SAVING...' : 'SAVE POLICY PAGE'}
                </button>
                <button
                  type="button"
                  onClick={() => setEditingPolicy(null)}
                  style={ui.secondaryBtn}
                >
                  CANCEL
                </button>
              </div>
            </form>
          )}

          <div style={ui.listGrid}>
            {policies.map((item) => (
              <div key={item.id} style={ui.listCard}>
                <div>
                  <span style={ui.badge}>
                    {item.is_published ? 'PUBLISHED' : 'DRAFT'} • /policy/
                    {item.slug}
                  </span>
                  <h4 style={ui.itemTitle}>{item.title}</h4>
                  <p style={ui.itemMeta}>{item.subtitle}</p>
                </div>
                <div style={ui.btnGroup}>
                  <button
                    type="button"
                    onClick={() => setEditingPolicy(item)}
                    style={ui.secondaryBtn}
                  >
                    EDIT
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeletePolicy(item.id)}
                    style={ui.dangerBtn}
                  >
                    DELETE
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

const ui: Record<string, React.CSSProperties> = {
  wrapper: {
    padding: '24px',
    color: '#ffffff',
    maxWidth: '1100px',
    margin: '0 auto',
  },
  topHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '16px',
    marginBottom: '24px',
  },
  heading: {
    margin: 0,
    fontSize: '16px',
    letterSpacing: '3px',
    fontWeight: 600,
  },
  subHeading: {
    margin: '6px 0 0',
    fontSize: '10px',
    letterSpacing: '1.8px',
    color: '#777777',
  },
  toast: {
    padding: '8px 14px',
    border: '1px solid #333333',
    backgroundColor: '#0d0d0d',
    fontSize: '10px',
    letterSpacing: '2px',
    color: '#ffffff',
  },
  tabBar: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '10px',
    marginBottom: '24px',
  },
  tabBtn: {
    backgroundColor: '#070707',
    border: '1px solid #1f1f1f',
    padding: '10px 16px',
    fontSize: '10px',
    letterSpacing: '2px',
    cursor: 'pointer',
  },
  card: {
    backgroundColor: '#070707',
    border: '1px solid #1a1a1a',
    padding: '24px',
    display: 'flex',
    flexDirection: 'column',
    gap: '18px',
  },
  formTitle: {
    margin: 0,
    fontSize: '12px',
    letterSpacing: '2.5px',
    color: '#cccccc',
  },
  grid2: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
    gap: '16px',
  },
  grid3: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
    gap: '16px',
  },
  field: {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
  },
  label: {
    fontSize: '10px',
    letterSpacing: '2px',
    color: '#888888',
  },
  input: {
    backgroundColor: '#030303',
    border: '1px solid #222222',
    color: '#ffffff',
    padding: '10px 12px',
    fontSize: '12px',
    letterSpacing: '0.8px',
    outline: 'none',
  },
  textarea: {
    backgroundColor: '#030303',
    border: '1px solid #222222',
    color: '#ffffff',
    padding: '10px 12px',
    fontSize: '12px',
    letterSpacing: '0.6px',
    outline: 'none',
    resize: 'vertical',
  },
  checkboxRow: {
    display: 'flex',
    gap: '24px',
    flexWrap: 'wrap',
  },
  checkLabel: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    fontSize: '10px',
    letterSpacing: '1.8px',
    color: '#cccccc',
    cursor: 'pointer',
  },
  primaryBtn: {
    backgroundColor: '#ffffff',
    color: '#000000',
    border: '1px solid #ffffff',
    padding: '11px 20px',
    fontSize: '10px',
    fontWeight: 600,
    letterSpacing: '2px',
    cursor: 'pointer',
    alignSelf: 'flex-start',
  },
  secondaryBtn: {
    backgroundColor: 'transparent',
    color: '#cccccc',
    border: '1px solid #2a2a2a',
    padding: '8px 14px',
    fontSize: '10px',
    letterSpacing: '1.8px',
    cursor: 'pointer',
  },
  dangerBtn: {
    backgroundColor: 'transparent',
    color: '#ef4444',
    border: '1px solid #3f1515',
    padding: '8px 14px',
    fontSize: '10px',
    letterSpacing: '1.8px',
    cursor: 'pointer',
  },
  btnGroup: {
    display: 'flex',
    gap: '10px',
    alignItems: 'center',
  },
  sectionStack: {
    display: 'flex',
    flexDirection: 'column',
    gap: '20px',
  },
  actionRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  listGrid: {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
  },
  listCard: {
    backgroundColor: '#070707',
    border: '1px solid #191919',
    padding: '18px 20px',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '16px',
  },
  badge: {
    fontSize: '9px',
    letterSpacing: '2px',
    color: '#777777',
  },
  itemTitle: {
    margin: '6px 0 4px',
    fontSize: '13px',
    letterSpacing: '1.5px',
    color: '#ffffff',
  },
  itemMeta: {
    margin: 0,
    fontSize: '11px',
    color: '#888888',
  },
  sectionEditor: {
    display: 'flex',
    flexDirection: 'column',
    gap: '14px',
    borderTop: '1px solid #181818',
    paddingTop: '16px',
  },
  subBox: {
    backgroundColor: '#040404',
    border: '1px solid #1a1a1a',
    padding: '14px',
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
  },
};

export default AdminFooter;
