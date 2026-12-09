import React, { useEffect, useState } from 'react';
import { supabase } from '@/supabaseClient';

type SubSection = 'contact' | 'link' | 'policy';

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
  column_title: '',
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
  sections: [{ heading: '', body: '' }],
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
        sections: (item.sections || []).map((s) => ({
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
        <form onSubmit={handleSaveSettings} style={ui.box}>
          <input
            style={ui.input}
            placeholder={dbSettings.brand_name || 'Brand'}
            value={settingsDraft.brand_name}
            onChange={(e) =>
              setSettingsDraft({ ...settingsDraft, brand_name: e.target.value })
            }
          />

          <input
            style={ui.input}
            placeholder={dbSettings.contact_phone || 'Phone'}
            value={settingsDraft.contact_phone}
            onChange={(e) =>
              setSettingsDraft({ ...settingsDraft, contact_phone: e.target.value })
            }
          />

          <input
            style={ui.input}
            placeholder={dbSettings.contact_email || 'Email'}
            value={settingsDraft.contact_email}
            onChange={(e) =>
              setSettingsDraft({ ...settingsDraft, contact_email: e.target.value })
            }
          />

          <input
            style={ui.input}
            placeholder={dbSettings.tagline || 'Tagline'}
            value={settingsDraft.tagline}
            onChange={(e) =>
              setSettingsDraft({ ...settingsDraft, tagline: e.target.value })
            }
          />

          <input
            style={ui.input}
            placeholder={dbSettings.copyright_text || 'Copyright'}
            value={settingsDraft.copyright_text}
            onChange={(e) =>
              setSettingsDraft({
                ...settingsDraft,
                copyright_text: e.target.value,
              })
            }
          />

          <button type="submit" disabled={saving} style={ui.saveBtn}>
            {saving ? 'SAVING...' : 'SAVE'}
          </button>
        </form>
      )}

      {subTab === 'link' && (
        <div style={ui.stack}>
          <button
            type="button"
            onClick={() => openLinkEditor()}
            style={ui.addBtn}
          >
            + ADD
          </button>

          {editingLink && (
            <form onSubmit={handleSaveLink} style={ui.box}>
              <input
                style={ui.input}
                placeholder={activeEditingLinkOriginal?.column_title || 'Group'}
                value={editingLink.column_title}
                onChange={(e) =>
                  setEditingLink({ ...editingLink, column_title: e.target.value })
                }
              />

              <input
                style={ui.input}
                placeholder={activeEditingLinkOriginal?.label || 'Label'}
                value={editingLink.label}
                onChange={(e) =>
                  setEditingLink({ ...editingLink, label: e.target.value })
                }
              />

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
                <option value="external">EXTERNAL</option>
                <option value="internal">INTERNAL</option>
                <option value="policy">POLICY</option>
              </select>

              <input
                style={ui.input}
                placeholder={activeEditingLinkOriginal?.target_url || 'URL'}
                value={editingLink.target_url}
                onChange={(e) =>
                  setEditingLink({ ...editingLink, target_url: e.target.value })
                }
              />

              <input
                style={ui.input}
                type="number"
                placeholder={String(activeEditingLinkOriginal?.sort_order ?? 0)}
                value={editingLink.sort_order || ''}
                onChange={(e) =>
                  setEditingLink({
                    ...editingLink,
                    sort_order: Number(e.target.value),
                  })
                }
              />

              <div style={ui.row}>
                <label style={ui.check}>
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

                <label style={ui.check}>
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

              <div style={ui.row}>
                <button type="submit" disabled={saving} style={ui.saveBtn}>
                  {saving ? 'SAVING...' : 'SAVE'}
                </button>
                <button
                  type="button"
                  onClick={() => setEditingLink(null)}
                  style={ui.ghostBtn}
                >
                  CANCEL
                </button>
              </div>
            </form>
          )}

          <div style={ui.list}>
            {links.map((item) => (
              <div key={item.id} style={ui.listRow}>
                <div style={ui.listText}>
                  <span style={ui.itemMain}>{item.label}</span>
                  <span style={ui.itemSub}>{item.target_url}</span>
                </div>
                <div style={ui.row}>
                  <button
                    type="button"
                    onClick={() => openLinkEditor(item)}
                    style={ui.ghostBtn}
                  >
                    EDIT
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteLink(item.id)}
                    style={ui.delBtn}
                  >
                    DELETE
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {subTab === 'policy' && (
        <div style={ui.stack}>
          <button
            type="button"
            onClick={() => openPolicyEditor()}
            style={ui.addBtn}
          >
            + ADD
          </button>

          {editingPolicy && (
            <form onSubmit={handleSavePolicy} style={ui.box}>
              <input
                style={ui.input}
                placeholder={activeEditingPolicyOriginal?.title || 'Title'}
                value={editingPolicy.title}
                onChange={(e) =>
                  setEditingPolicy({ ...editingPolicy, title: e.target.value })
                }
              />

              <input
                style={ui.input}
                placeholder={activeEditingPolicyOriginal?.slug || 'Slug'}
                value={editingPolicy.slug}
                onChange={(e) =>
                  setEditingPolicy({ ...editingPolicy, slug: e.target.value })
                }
              />

              <input
                style={ui.input}
                placeholder={activeEditingPolicyOriginal?.subtitle || 'Subtitle'}
                value={editingPolicy.subtitle}
                onChange={(e) =>
                  setEditingPolicy({
                    ...editingPolicy,
                    subtitle: e.target.value,
                  })
                }
              />

              <input
                style={ui.input}
                type="number"
                placeholder={String(activeEditingPolicyOriginal?.sort_order ?? 0)}
                value={editingPolicy.sort_order || ''}
                onChange={(e) =>
                  setEditingPolicy({
                    ...editingPolicy,
                    sort_order: Number(e.target.value),
                  })
                }
              />

              {editingPolicy.sections.map((sec, index) => {
                const origSec = activeEditingPolicyOriginal?.sections?.[index];
                return (
                  <div key={index} style={ui.secBox}>
                    <input
                      style={ui.input}
                      placeholder={origSec?.heading || 'Heading'}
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
                      placeholder={origSec?.body || 'Body'}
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

                    {editingPolicy.sections.length > 1 && (
                      <button
                        type="button"
                        style={ui.delBtn}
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
                );
              })}

              <button
                type="button"
                style={ui.ghostBtn}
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
                + SECTION
              </button>

              <label style={ui.check}>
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

              <div style={ui.row}>
                <button type="submit" disabled={saving} style={ui.saveBtn}>
                  {saving ? 'SAVING...' : 'SAVE'}
                </button>
                <button
                  type="button"
                  onClick={() => setEditingPolicy(null)}
                  style={ui.ghostBtn}
                >
                  CANCEL
                </button>
              </div>
            </form>
          )}

          <div style={ui.list}>
            {policies.map((item) => (
              <div key={item.id} style={ui.listRow}>
                <div style={ui.listText}>
                  <span style={ui.itemMain}>{item.title}</span>
                  <span style={ui.itemSub}>/policy/{item.slug}</span>
                </div>
                <div style={ui.row}>
                  <button
                    type="button"
                    onClick={() => openPolicyEditor(item)}
                    style={ui.ghostBtn}
                  >
                    EDIT
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeletePolicy(item.id)}
                    style={ui.delBtn}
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

export default AdminFooter;
