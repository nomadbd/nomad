import React from 'react';
import { PolicyItem, footerUi as ui } from './adminFooterTypes';

interface AdminFooterPoliciesTabProps {
  policies: PolicyItem[];
  editingPolicy: PolicyItem | null;
  activeEditingPolicyOriginal?: PolicyItem;
  saving: boolean;
  onOpenEditor: (item?: PolicyItem) => void;
  onChangeEditing: (next: PolicyItem | null) => void;
  onSave: (e: React.FormEvent) => void;
  onDelete: (id?: string) => void;
}

export const AdminFooterPoliciesTab: React.FC<AdminFooterPoliciesTabProps> = ({
  policies,
  editingPolicy,
  activeEditingPolicyOriginal,
  saving,
  onOpenEditor,
  onChangeEditing,
  onSave,
  onDelete,
}) => {
  return (
    <div style={ui.stack}>
      <button
        type="button"
        onClick={() => onOpenEditor()}
        style={ui.addBtn}
      >
        + ADD
      </button>

      {editingPolicy && (
        <form onSubmit={onSave} style={ui.box}>
          <input
            style={ui.input}
            placeholder={activeEditingPolicyOriginal?.title || 'Title'}
            value={editingPolicy.title}
            onChange={(e) =>
              onChangeEditing({ ...editingPolicy, title: e.target.value })
            }
          />

          <input
            style={ui.input}
            placeholder={activeEditingPolicyOriginal?.slug || 'Slug'}
            value={editingPolicy.slug}
            onChange={(e) =>
              onChangeEditing({ ...editingPolicy, slug: e.target.value })
            }
          />

          <input
            style={ui.input}
            placeholder={activeEditingPolicyOriginal?.subtitle || 'Subtitle'}
            value={editingPolicy.subtitle}
            onChange={(e) =>
              onChangeEditing({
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
              onChangeEditing({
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
                    onChangeEditing({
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
                    onChangeEditing({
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
                      onChangeEditing({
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
              onChangeEditing({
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
                onChangeEditing({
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
              onClick={() => onChangeEditing(null)}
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
                onClick={() => onOpenEditor(item)}
                style={ui.ghostBtn}
              >
                EDIT
              </button>
              <button
                type="button"
                onClick={() => onDelete(item.id)}
                style={ui.delBtn}
              >
                DELETE
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
