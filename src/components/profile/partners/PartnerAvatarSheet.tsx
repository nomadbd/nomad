interface PartnerAvatarSheetProps {
  isOpen: boolean;
  avatarUrl: string | null;
  onClose: () => void;
  onChangeAvatar: () => void;
  onRemoveAvatar: () => void;
}

export default function PartnerAvatarSheet({
  isOpen,
  avatarUrl,
  onClose,
  onChangeAvatar,
  onRemoveAvatar,
}: PartnerAvatarSheetProps) {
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
          bottom: 0,
          zIndex: 1101,
          backgroundColor: '#111111',
          borderTopLeftRadius: '20px',
          borderTopRightRadius: '20px',
          display: 'flex',
          flexDirection: 'column',
          transform: isOpen ? 'translateY(0)' : 'translateY(110%)',
          transition: 'transform 0.35s cubic-bezier(0.32, 0.72, 0, 1)',
          willChange: 'transform',
          boxShadow: '0 -10px 40px rgba(0,0,0,0.5)',
          paddingBottom: 'max(20px, env(safe-area-inset-bottom))',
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
            PROFILE PICTURE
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
            display: 'flex',
            flexDirection: 'column',
            gap: '10px',
          }}
        >
          <button
            type="button"
            onClick={onChangeAvatar}
            style={{
              width: '100%',
              padding: '14px',
              borderRadius: '12px',
              border: 'none',
              background: '#FFFFFF',
              color: '#000000',
              fontSize: '12px',
              fontWeight: '700',
              letterSpacing: '1.5px',
              cursor: 'pointer',
            }}
          >
            CHANGE PICTURE
          </button>

          {avatarUrl && (
            <button
              type="button"
              onClick={onRemoveAvatar}
              style={{
                width: '100%',
                padding: '14px',
                borderRadius: '12px',
                border: '1px solid #2A2A2A',
                background: '#181818',
                color: '#FF4D4D',
                fontSize: '12px',
                fontWeight: '700',
                letterSpacing: '1.5px',
                cursor: 'pointer',
              }}
            >
              REMOVE PICTURE
            </button>
          )}
        </div>
      </div>
    </>
  );
}
