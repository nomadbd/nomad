import React from 'react';
import { FooterSettingsForm, footerUi as ui } from './adminFooterTypes';

interface AdminFooterContactTabProps {
  dbSettings: FooterSettingsForm;
  settingsDraft: FooterSettingsForm;
  saving: boolean;
  onChangeDraft: (next: FooterSettingsForm) => void;
  onSubmit: (e: React.FormEvent) => void;
}

export const AdminFooterContactTab: React.FC<AdminFooterContactTabProps> = ({
  dbSettings,
  settingsDraft,
  saving,
  onChangeDraft,
  onSubmit,
}) => {
  return (
    <form onSubmit={onSubmit} style={ui.box}>
      <input
        style={ui.input}
        placeholder={dbSettings.brand_name || 'Brand'}
        value={settingsDraft.brand_name}
        onChange={(e) =>
          onChangeDraft({ ...settingsDraft, brand_name: e.target.value })
        }
      />

      <input
        style={ui.input}
        placeholder={dbSettings.contact_phone || 'Phone'}
        value={settingsDraft.contact_phone}
        onChange={(e) =>
          onChangeDraft({ ...settingsDraft, contact_phone: e.target.value })
        }
      />

      <input
        style={ui.input}
        placeholder={dbSettings.contact_email || 'Email'}
        value={settingsDraft.contact_email}
        onChange={(e) =>
          onChangeDraft({ ...settingsDraft, contact_email: e.target.value })
        }
      />

      <input
        style={ui.input}
        placeholder={dbSettings.tagline || 'Tagline'}
        value={settingsDraft.tagline}
        onChange={(e) =>
          onChangeDraft({ ...settingsDraft, tagline: e.target.value })
        }
      />

      <input
        style={ui.input}
        placeholder={dbSettings.copyright_text || 'Copyright'}
        value={settingsDraft.copyright_text}
        onChange={(e) =>
          onChangeDraft({
            ...settingsDraft,
            copyright_text: e.target.value,
          })
        }
      />

      <button type="submit" disabled={saving} style={ui.saveBtn}>
        {saving ? 'SAVING...' : 'SAVE'}
      </button>
    </form>
  );
};
