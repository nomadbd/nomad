import React from 'react';
import {
  BASE_FONT,
  type InlineFeedback,
  type PendingStaffAction,
} from './staffBottomSheet.types';

interface StaffSecurityConfirmModalProps {
  isOpen: boolean;
  staffName: string;
  pendingAction: PendingStaffAction;
  requiredConfirmPhrase: string;
  confirmText: string;
  isSaving: boolean;
  feedback: InlineFeedback | null;
  onConfirmTextChange: (value: string) => void;
  onExecute: () => void;
  onCancel: () => void;
}

export const StaffSecurityConfirmModal: React.FC<
  StaffSecurityConfirmModalProps
> = ({
  isOpen,
  staffName,
  pendingAction,
  requiredConfirmPhrase,
  confirmText,
  isSaving,
  feedback,
  onConfirmTextChange,
  onExecute,
  onCancel,
}) => {
  if (!isOpen) return null;

  const isOwnerAction = pendingAction === 'TOGGLE_OWNER';
  const isPhraseMatched =
    confirmText.toUpperCase().trim() === requiredConfirmPhrase;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.9)',
        backdropFilter: 'blur(8px)',
        zIndex: 200,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
        fontFamily: BASE_FONT,
      }}
    >
      <div
        style={{
          backgroundColor: '#09090b',
          border: isOwnerAction ? '1px solid #b45309' : '1px solid #27272a',
          borderRadius: '16px',
          padding: '24px',
          width: '100%',
          maxWidth: '380px',
          boxSizing: 'border-box',
          display: 'flex',
          flexDirection: 'column',
          gap: '14px',
        }}
      >
        <div>
          <div
            style={{
              fontSize: '14px',
              fontWeight: 700,
              color: isOwnerAction ? '#f59e0b' : '#ffffff',
            }}
          >
            {isOwnerAction ? 'Critical Security Gate' : 'Security Confirmation'}
          </div>
          <div
            style={{
              fontSize: '12px',
              color: '#a1a1aa',
              marginTop: '6px',
              lineHeight: 1.5,
              overflowWrap: 'anywhere',
            }}
          >
            Type{' '}
            <span
              style={{
                color: isOwnerAction ? '#f59e0b' : '#ef4444',
                fontWeight: 700,
              }}
            >
              {requiredConfirmPhrase}
            </span>{' '}
            to apply changes for{' '}
            <strong style={{ color: '#ffffff' }}>{staffName}</strong>.
          </div>
        </div>

        <input
          type="text"
          value={confirmText}
          onChange={(e) => onConfirmTextChange(e.target.value)}
          placeholder={requiredConfirmPhrase}
          style={{
            width: '100%',
            backgroundColor: '#121215',
            border: isOwnerAction ? '1px solid #b45309' : '1px solid #3f3f46',
            borderRadius: '8px',
            padding: '10px 12px',
            color: isOwnerAction ? '#f59e0b' : '#ef4444',
            fontSize: '13px',
            fontWeight: 600,
            fontFamily: BASE_FONT,
            outline: 'none',
            boxSizing: 'border-box',
          }}
        />

        {feedback && feedback.target === 'confirm' && (
          <div
            style={{
              fontSize: '12px',
              fontWeight: 500,
              lineHeight: 1.45,
              color: feedback.type === 'success' ? '#22c55e' : '#ef4444',
              overflowWrap: 'anywhere',
            }}
          >
            {feedback.text}
          </div>
        )}

        <div style={{ display: 'flex', gap: '10px', marginTop: '2px' }}>
          <button
            type="button"
            onClick={onExecute}
            disabled={isSaving || !isPhraseMatched}
            style={{
              flex: 1,
              backgroundColor: isPhraseMatched
                ? isOwnerAction
                  ? '#d97706'
                  : '#ef4444'
                : '#27272a',
              color: '#ffffff',
              border: 'none',
              borderRadius: '8px',
              padding: '11px',
              fontWeight: 600,
              fontSize: '12px',
              fontFamily: BASE_FONT,
              cursor: isSaving ? 'not-allowed' : 'pointer',
            }}
          >
            {isSaving ? 'Processing...' : 'Execute'}
          </button>
          <button
            type="button"
            onClick={onCancel}
            style={{
              flex: 1,
              backgroundColor: 'transparent',
              color: '#a1a1aa',
              border: '1px solid #27272a',
              borderRadius: '8px',
              padding: '11px',
              fontSize: '12px',
              fontFamily: BASE_FONT,
              cursor: 'pointer',
            }}
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
};
