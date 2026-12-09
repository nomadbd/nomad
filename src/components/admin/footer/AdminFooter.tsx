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
}

interface FooterLinkItem {
  id?: string;
  column_title: string;
  label: string;
  link_type: string;
  target_url: string;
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
  sections: PolicySection[];
  is_published: boolean;
  sort_order: number;
}

const emptyLink: FooterLinkItem = {
  column_title: 'SOCIAL',
  label: '',
  link_type: 'external',
  target_url: '',
  open_in_new_tab: true,
  sort_order: 0,
  is_active: true,
};

const emptyPolicy: PolicyItem = {
  slug: '',
  title: '',
  subtitle: '',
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
  });

  const [links, setLinks] = useState<FooterLinkItem[]>([]);
  const [editingLink, setEditingLink] = useState<FooterLinkItem | null>(null);

  const [policies, setPolicies] = useState<PolicyItem[]>([]);
  const [editingPolicy, setEditingPolicy] = useState<PolicyItem | null>(null);

  const notify = (msg: string) => {
    setStatusMsg(msg);
    setTimeout(() => setStatusMsg(''), 3000);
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
      setSettings({
        id: settingsRes.data.id || 'default',
        brand_name: settingsRes.data.brand_name ?? 'NOMAD',
        tagline: settingsRes.data.tagline ?? '',
        copyright_text:
          settingsRes.data.copyright_text ?? '© {YEAR} NOMAD. ALL RIGHTS RESERVED.',
        contact_email: settingsRes.data.contact_email ?? '',
        contact_phone: settingsRes.data.contact_phone ?? '',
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
      id: 'default',
      brand_name: settings.brand_name.trim(),
      tagline: settings.tagline.trim(),
      copyright_text: settings.copyright_text.trim(),
      contact_email: settings.contact_email.trim(),
      contact_phone: settings.contact_phone.trim(),
      updated_at: new Date().toISOString(),
      updated_by: user?.id || null,
    });

    setSaving(false);
    if (error) {
      notify(`ERROR: ${error.message}`);
    } else {
      notify('SAVED');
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
      notify(`ERROR: ${error.message}`);
    } else {
      setEditingLink(null);
      await fetchAll();
      notify('LINK SAVED');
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
      notify('POLICY SAVED');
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
          <h2 style={ui.heading}>FOOTER</h2>
          <p style={ui.subHeading}>BRAND, LINKS & POLICIES</p>
        </div>

        {statusMsg && <div style={ui.toast}>{statusMsg}</div>}
      </div>

      <div style={ui.tabBar}>
        <button
          type="button"
          onClick={() => setSubTab('settings')}
          style={{
            ...ui.tabBtn,
            borderColor: subTab === 'settings' ? '#ffffff' : '#1c1c1c',
            color: subTab === 'settings' ? '#ffffff' : '#777777',
          }}
        >
          BRAND & CONTACT
        </button>

        <button
          type="button"
          onClick={() => setSubTab('links')}
          style={{
            ...ui.tabBtn,
            borderColor: subTab === 'links' ? '#ffffff' : '#1c1c1c',
            color: subTab === 'links' ? '#ffffff' : '#777777',
          }}
        >
          LINKS ({links.length})
        </button>

        <button
          type="button"
          onClick={() => setSubTab('policies')}
          style={{
            ...ui.tabBtn,
            borderColor: subTab === 'policies' ? '#ffffff' : '#1c1c1c',
            color: subTab === 'policies' ? '#ffffff' : '#777777',
          }}
        >
          POLICIES ({policies.length})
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
              <label style={ui.label}>COPYRIGHT ({'{YEAR}'})</label>
              <input
                style={ui.input}
                value={settings.copyright_text}
                onChange={(e) =>
                  setSettings({ ...settings, copyright_text: e.target.value })
                }
              />
            </div>

            <div style={ui.field}>
              <label style={ui.label}>PHONE (CALL & WHATSAPP)</label>
              <input
                style={ui.input}
                placeholder="015XXXXXXXX"
                value={settings.contact_phone}
                onChange={(e) =>
                  setSettings({ ...settings, contact_phone: e.target.value })
                }
              />
            </div>

            <div style={ui.field}>
              <label style={ui.label}>EMAIL</label>
              <input
                style={ui.input}
                type="email"
                placeholder="name@domain.com"
                value={settings.contact_email}
                onChange={(e) =>
                  setSettings({ ...settings, contact_email: e.target.value })
                }
              />
            </div>
          </div>

          <div style={ui.field}>
            <label style={ui.label}>TAGLINE</label>
            <input
              style={ui.input}
              value={settings.tagline}
              onChange={(e) =>
                setSettings({ ...settings, tagline: e.target.value })
              }
            />
          </div>

          <button type="submit" disabled={saving} style={ui.primaryBtn}>
            {saving ? 'SAVING...' : 'SAVE'}
          </button>
        </form>
      )}

      {subTab === 'links' && (
        <div style={ui.sectionStack}>
          <button
            type="button"
            onClick={() => setEditingLink({ ...emptyLink })}
            style={ui.primaryBtn}
          >
            + ADD LINK
          </button>

          {editingLink && (
            <form onSubmit={handleSaveLink} style={ui.card}>
              <h3 style={ui.formTitle}>
                {editingLink.id ? 'EDIT LINK' : 'NEW LINK'}
              </h3>

              <div style={ui.grid2}>
                <div style={ui.field}>
                  <label style={ui.label}>GROUP TITLE</label>
                  <input
                    style={ui.input}
                    placeholder="SOCIAL"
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
                  <label style={ui.label}>LABEL</label>
                  <input
                    style={ui.input}
                    placeholder="Facebook"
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
                        target_url: '',
                        open_in_new_tab: nextType === 'external',
                      });
                    }}
                  >
                    <option value="external">EXTERNAL URL</option>
                    <option value="internal">INTERNAL PATH</option>
                    <option value="policy">POLICY SLUG</option>
                  </select>
                </div>

                <div style={ui.field}>
                  <label style={ui.label}>TARGET URL</label>
                  <input
                    style={ui.input}
                    placeholder={
                      editingLink.link_type === 'external'
                        ? 'https://facebook.com/nomadbysh'
                        : '/contact'
                    }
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
                  <label style={ui.label}>ORDER</label>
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
                  NEW TAB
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
                  {saving ? 'SAVING...' : 'SAVE'}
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
                  <span style={ui.badge}>{item.column_title}</span>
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
          <button
            type="button"
            onClick={() => setEditingPolicy({ ...emptyPolicy })}
            style={ui.primaryBtn}
          >
            + NEW POLICY
          </button>

          {editingPolicy && (
            <form onSubmit={handleSavePolicy} style={ui.card}>
              <h3 style={ui.formTitle}>
                {editingPolicy.id ? 'EDIT POLICY' : 'NEW POLICY'}
              </h3>

              <div style={ui.grid2}>
                <div style={ui.field}>
                  <label style={ui.label}>TITLE</label>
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
                  <label style={ui.label}>SLUG (/policy/slug)</label>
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

                <div style={ui.field}>
                  <label style={ui.label}>ORDER</label>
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
              </div>

              <div style={ui.sectionEditor}>
                <div style={ui.actionRow}>
                  <label style={ui.label}>SECTIONS</label>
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
                      <span style={ui.badge}>0{index + 1}</span>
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
                      placeholder="HEADING"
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
                      placeholder="CONTENT"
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
                PUBLISHED
              </label>

              <div style={ui.btnGroup}>
                <button type="submit" disabled={saving} style={ui.primaryBtn}>
                  {saving ? 'SAVING...' : 'SAVE'}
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
    padding: '28px 20px',
    color: '#ffffff',
    maxWidth: '960px',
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
    fontSize: '15px',
    fontWeight: 600,
    letterSpacing: '3px',
    textTransform: 'uppercase',
  },
  subHeading: {
    margin: '6px 0 0',
    fontSize: '10px',
    letterSpacing: '2px',
    color: '#737373',
    textTransform: 'uppercase',
  },
  toast: {
    padding: '8px 14px',
    border: '1px solid #2b2b2b',
    backgroundColor: '#0a0a0a',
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
    backgroundColor: '#060606',
    border: '1px solid #1c1c1c',
    padding: '10px 16px',
    fontSize: '10px',
    letterSpacing: '2px',
    cursor: 'pointer',
    textTransform: 'uppercase',
  },
  card: {
    backgroundColor: '#060606',
    border: '1px solid #181818',
    padding: '24px',
    display: 'flex',
    flexDirection: 'column',
    gap: '18px',
  },
  formTitle: {
    margin: 0,
    fontSize: '12px',
    letterSpacing: '2.2px',
    color: '#d4d4d4',
    textTransform: 'uppercase',
  },
  grid2: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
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
    color: '#808080',
    textTransform: 'uppercase',
  },
  input: {
    backgroundColor: '#030303',
    border: '1px solid #1f1f1f',
    color: '#ffffff',
    padding: '10px 12px',
    fontSize: '12px',
    letterSpacing: '0.6px',
    outline: 'none',
  },
  textarea: {
    backgroundColor: '#030303',
    border: '1px solid #1f1f1f',
    color: '#ffffff',
    padding: '10px 12px',
    fontSize: '12px',
    letterSpacing: '0.5px',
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
    textTransform: 'uppercase',
  },
  primaryBtn: {
    backgroundColor: '#ffffff',
    color: '#000000',
    border: '1px solid #ffffff',
    padding: '10px 18px',
    fontSize: '10px',
    fontWeight: 600,
    letterSpacing: '2px',
    cursor: 'pointer',
    alignSelf: 'flex-start',
    textTransform: 'uppercase',
  },
  secondaryBtn: {
    backgroundColor: 'transparent',
    color: '#cccccc',
    border: '1px solid #242424',
    padding: '8px 14px',
    fontSize: '10px',
    letterSpacing: '1.8px',
    cursor: 'pointer',
    textTransform: 'uppercase',
  },
  dangerBtn: {
    backgroundColor: 'transparent',
    color: '#ef4444',
    border: '1px solid #351414',
    padding: '8px 14px',
    fontSize: '10px',
    letterSpacing: '1.8px',
    cursor: 'pointer',
    textTransform: 'uppercase',
  },
  btnGroup: {
    display: 'flex',
    gap: '10px',
    alignItems: 'center',
  },
  sectionStack: {
    display: 'flex',
    flexDirection: 'column',
    gap: '18px',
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
    backgroundColor: '#060606',
    border: '1px solid #171717',
    padding: '16px 20px',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '16px',
  },
  badge: {
    fontSize: '9px',
    letterSpacing: '2px',
    color: '#737373',
    textTransform: 'uppercase',
  },
  itemTitle: {
    margin: '6px 0 4px',
    fontSize: '13px',
    letterSpacing: '1.4px',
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
    borderTop: '1px solid #161616',
    paddingTop: '16px',
  },
  subBox: {
    backgroundColor: '#040404',
    border: '1px solid #171717',
    padding: '14px',
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
  },
};

export default AdminFooter;
