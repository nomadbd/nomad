import { CSSProperties } from 'react';

interface PartnerChangePasswordSheetProps {
  isOpen: boolean;
  keyboardOffset: number;
  currentPassword: string;
  newPassword: string;
  isPasswordDirty: boolean;
  passwordError?: string;
  onClose: () => void;
  onCurrentPasswordChange: (val: string) => void;
  onNewPasswordChange: (val: string) => void;
  onSubmit: () => void | Promise<void>;
  labelStyle: CSSProperties;
  getInputStyle: (hasError?: boolean, bottomMargin?: string) => CSSProperties;
  inlineErrorStyle: CSSProperties;
}

export default function PartnerChangePasswordSheet({
  isOpen,
  keyboardOffset,
  currentPassword,
  newPassword,
  isPasswordDirty,
  passwordError,
  onClose,
  onCurrentPasswordChange,
  onNewPasswordChange,
  onSubmit,
  labelStyle,
  getInputStyle,
  inlineErrorStyle,
}: PartnerChangePasswordSheetProps) {
  return (
    <>
      <div
        onClick={onClose}
        style={{
          position: 'fixed',
          inset: 0,
          backgroundColor: 'rgba(0,0,0,0.6)',
          zIndex: 1100,
          opacity: isOpen ? 1 : 0,
          pointerEvents: isOpen ? 'auto' : 'none',
          transition: 'opacity 0.3s ease',
        }}
      />

      <div
        style={{
          position: 'fixed',
          left: 0,
          right: 0,
          bottom: keyboardOffset,
          zIndex: 1101,
          backgroundColor: '#111111',
          borderTopLeftRadius: '20px',
          borderTopRightRadius: '20px',
          display: 'flex',
          flexDirection: 'column',
          maxHeight: '85vh',
          transform: isOpen ? 'translateY(0)' : 'translateY(110%)',
          transition:
            'transform 0.35s cubic-bezier(0.32, 0.72, 0, 1), bottom 0.25s ease',
          willChange: 'transform, bottom',
          boxShadow: '0 -10px 40px rgba(0,0,0,0.5)',
        }}
      >
        <div
          style={{
            width: '40px',
            height: '4px',
            backgroundColor: '#333333',
            borderRadius: '2px',
            margin: '12px auto 8px',
            flexShrink: 0,
          }}
        />

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '8px 20px 16px',
            flexShrink: 0,
          }}
        >
          <h3
            style={{
              margin: 0,
              fontSize: '15px',
              fontWeight: '600',
              letterSpacing: '1.5px',
              color: '#FFFFFF',
            }}
          >
            CHANGE PASSWORD
          </h3>
          <button
            type="button"
            onClick={onClose}
            style={{
              background: 'transparent',
              border: 'none',
              color: '#888888',
              fontSize: '22px',
              cursor: 'pointer',
              padding: '4px 8px',
              lineHeight: 1,
            }}
          >
            ×
          </button>
        </div>

        <div
          style={{
            padding: '0 20px',
            overflowY: 'auto',
            flex: 1,
          }}
        >
          <p style={labelStyle}>CURRENT PASSWORD</p>
          <input
            type="password"
            placeholder="Current Password"
            value={currentPassword}
            onChange={(e) => onCurrentPasswordChange(e.target.value)}
            style={getInputStyle(Boolean(passwordError), '20px')}
          />

          <p style={labelStyle}>NEW PASSWORD</p>
          <input
            type="password"
            placeholder="New Password"
            value={newPassword}
            onChange={(e) => onNewPasswordChange(e.target.value)}
            style={getInputStyle(Boolean(passwordError), '8px')}
          />
          {passwordError && (
            <p style={{ ...inlineErrorStyle, marginBottom: '8px' }}>
              {passwordError}
            </p>
          )}
        </div>

        <div
          style={{
            padding: '16px 20px',
            paddingBottom: 'max(20px, env(safe-area-inset-bottom))',
            flexShrink: 0,
            borderTop: '1px solid #1A1A1A',
          }}
        >
          <button
            type="button"
            onClick={onSubmit}
            disabled={!isPasswordDirty}
            style={{
              width: '100%',
              padding: '14px',
              borderRadius: '12px',
              border: 'none',
              background: isPasswordDirty ? '#FFFFFF' : '#222222',
              color: isPasswordDirty ? '#000000' : '#666666',
              fontSize: '13px',
              fontWeight: '700',
              letterSpacing: '1.5px',
              cursor: isPasswordDirty ? 'pointer' : 'default',
              transition: 'all 0.2s ease',
            }}
          >
            UPDATE PASSWORD
          </button>
        </div>
      </div>
    </>
  );
}
