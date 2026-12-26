import React from 'react';
import { CloseIcon } from '@/components/icons';
import {
  BASE_FONT,
  CLEAN_INPUT_STYLE,
  getStaffInitials,
  type InlineFeedback,
  type StaffMember,
} from './staffBottomSheet.types';

interface StaffAvatarViewProps {
  staff: StaffMember;
  canManageAvatar: boolean;
  avatarReason: string;
  uploadingAvatar: boolean;
  feedback: InlineFeedback | null;
  onReasonChange: (value: string) => void;
  onSelectImage: () => void;
  onDeleteAvatar: () => void;
  onBack: () => void;
}

export const StaffAvatarView: React.FC<StaffAvatarViewProps> = ({
  staff,
  canManageAvatar,
  avatarReason,
  uploadingAvatar,
  feedback,
  onReasonChange,
  onSelectImage,
  onDeleteAvatar,
  onBack,
}) => {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: '18px',
        padding: '6px 0',
        width: '100%',
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          width: '100%',
          alignItems: 'center',
        }}
      >
        <span
          style={{
            fontSize: '13px',
            fontWeight: 600,
            color: '#a1a1aa',
          }}
        >
          Photo
        </span>
        <button
          type="button"
          onClick={onBack}
          aria-label="Close photo view"
          style={{
            backgroundColor: 'transparent',
            border: 'none',
            color: '#ffffff',
            width: '32px',
            height: '32px',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
          }}
        >
          <CloseIcon width={15} height={15} stroke="#ffffff" />
        </button>
      </div>

      <div
        style={{
          width: '124px',
          height: '124px',
          borderRadius: '50%',
          overflow: 'hidden',
          backgroundColor: '#141414',
          flexShrink: 0,
        }}
      >
        {staff.avatar_url ? (
          <img
            src={staff.avatar_url}
            alt={staff.name}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              display: 'block',
            }}
          />
        ) : (
          <div
            style={{
              width: '100%',
              height: '100%',
              color: '#ffffff',
              fontSize: '34px',
              fontWeight: 700,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {getStaffInitials(staff.name)}
          </div>
        )}
      </div>

      {canManageAvatar && (
        <div
          style={{
            width: '100%',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
          }}
        >
          <input
            type="text"
            value={avatarReason}
            onChange={(e) => onReasonChange(e.target.value)}
            placeholder="Reason"
            style={{
              ...CLEAN_INPUT_STYLE,
              color: '#e5e5e5',
            }}
          />

          {feedback && feedback.target === 'avatar' && (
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

          <div
            style={{
              display: 'flex',
              gap: '14px',
              alignItems: 'center',
              flexWrap: 'wrap',
              marginTop: '4px',
            }}
          >
            <button
              type="button"
              disabled={uploadingAvatar}
              onClick={onSelectImage}
              style={{
                backgroundColor: '#ffffff',
                color: '#000000',
                border: 'none',
                borderRadius: '999px',
                padding: '8px 20px',
                fontSize: '12px',
                fontWeight: 600,
                fontFamily: BASE_FONT,
                cursor: 'pointer',
              }}
            >
              {uploadingAvatar ? 'Uploading...' : 'Edit Photo'}
            </button>

            {staff.avatar_url && (
              <button
                type="button"
                onClick={onDeleteAvatar}
                style={{
                  backgroundColor: 'transparent',
                  color: '#ef4444',
                  border: 'none',
                  padding: '8px 6px',
                  fontSize: '12px',
                  fontWeight: 600,
                  fontFamily: BASE_FONT,
                  cursor: 'pointer',
                }}
              >
                Remove Photo
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
