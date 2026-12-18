import React from 'react';
import { FooterLinkItem, footerUi as ui } from './adminFooterTypes';

interface AdminFooterLinksTabProps {
  links: FooterLinkItem[];
  editingLink: FooterLinkItem | null;
  activeEditingLinkOriginal?: FooterLinkItem;
  saving: boolean;
  onOpenEditor: (item?: FooterLinkItem) => void;
  onChangeEditing: (next: FooterLinkItem | null) => void;
  onSave: (e: React.FormEvent) => void;
  onDelete: (id?: string) => void;
}

export const AdminFooterLinksTab: React.FC<AdminFooterLinksTabProps> = ({
  links,
  editingLink,
  activeEditingLinkOriginal,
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

      {editingLink && (
        <form onSubmit={onSave} style={ui.box}>
          <input
            style={ui.input}
            placeholder={activeEditingLinkOriginal?.column_title || 'Group'}
            value={editingLink.column_title}
            onChange={(e) =>
              onChangeEditing({ ...editingLink, column_title: e.target.value })
            }
          />

          <input
            style={ui.input}
            placeholder={activeEditingLinkOriginal?.label || 'Label'}
            value={editingLink.label}
            onChange={(e) =>
              onChangeEditing({ ...editingLink, label: e.target.value })
            }
          />

          <select
            style={ui.input}
            value={editingLink.link_type}
            onChange={(e) => {
              const nextType = e.target.value;
              onChangeEditing({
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
              onChangeEditing({ ...editingLink, target_url: e.target.value })
            }
          />

          <input
            style={ui.input}
            type="number"
            placeholder={String(activeEditingLinkOriginal?.sort_order ?? 0)}
            value={editingLink.sort_order || ''}
            onChange={(e) =>
              onChangeEditing({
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
                  onChangeEditing({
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
                  onChangeEditing({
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
              onClick={() => onChangeEditing(null)}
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
