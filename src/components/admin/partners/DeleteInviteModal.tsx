import React from 'react';
import {
  InviteLinkRecord,
  formatCreatedDateTime,
  formatCreatorNameAndDesignation,
} from './partnerInviteHelpers';
import { CreatorAvatar } from './CreatorAvatar';

interface DeleteInviteModalProps {
  invite: InviteLinkRecord;
  actionLoading: string | null;
  onClose: () => void;
  onConfirmDelete: (invite: InviteLinkRecord) => void;
}

export function DeleteInviteModal({
  invite,
  actionLoading,
  onClose,
  onConfirmDelete,
}: DeleteInviteModalProps) {
  const creator = formatCreatorNameAndDesignation(invite.creator);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-invite-modal-title"
      onClick={() => {
        if (!actionLoading) onClose();
      }}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 999,
        backgroundColor: 'rgba(0, 0, 0, 0.78)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: '360px',
          backgroundColor: '#09090b',
          border: '1px solid rgba(248, 113, 113, 0.35)',
          borderRadius: '12px',
          padding: '16px',
          boxShadow: '0 20px 50px rgba(0, 0, 0, 0.75)',
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
          color: '#e4e4e7',
          fontFamily: 'monospace, sans-serif',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '8px',
          }}
        >
          <span
            id="delete-invite-modal-title"
            style={{
              fontSize: '10px',
              fontWeight: 700,
              letterSpacing: '1.1px',
              textTransform: 'uppercase',
              color: '#f87171',
            }}
          >
            PERMANENT DELETE
          </span>
          <span
            style={{
              fontSize: '9px',
              padding: '2px 7px',
              borderRadius: '9999px',
              backgroundColor: 'rgba(248, 113, 113, 0.12)',
              color: '#fca5a5',
              border: '1px solid rgba(248, 113, 113, 0.28)',
              letterSpacing: '0.8px',
            }}
          >
            IRREVERSIBLE
          </span>
        </div>

        <div style={{ fontSize: '11px', lineHeight: 1.5, color: '#d4d4d8' }}>
          Are you sure you want to permanently delete{' '}
          <span style={{ color: '#ffffff', fontWeight: 700 }}>
            /invite/{invite.token.slice(0, 8)}...
          </span>
          ? This action cannot be undone.
        </div>

        <div
          style={{
            backgroundColor: '#050507',
            border: '1px solid rgba(255, 255, 255, 0.1)',
            borderRadius: '8px',
            padding: '9px 11px',
            fontSize: '10px',
            color: '#d4d4d8',
            display: 'flex',
            flexDirection: 'column',
            gap: '4px',
          }}
        >
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              flexWrap: 'wrap',
            }}
          >
            <span>CREATED BY:</span>
            <CreatorAvatar name={creator.name} avatarUrl={creator.avatarUrl} size={15} />
            <span style={{ color: '#f4f4f5', fontWeight: 700 }}>{creator.name}</span>
            <span>· {creator.designation}</span>
          </div>
          <div>CREATED: {formatCreatedDateTime(invite.created_at)}</div>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'flex-end',
            gap: '8px',
            paddingTop: '4px',
          }}
        >
          <button
            type="button"
            disabled={Boolean(actionLoading)}
            onClick={onClose}
            style={{
              backgroundColor: 'rgba(255, 255, 255, 0.06)',
              color: '#e4e4e7',
              border: '1px solid rgba(255, 255, 255, 0.18)',
              borderRadius: '6px',
              padding: '6px 12px',
              fontSize: '10px',
              fontWeight: 700,
              cursor: 'pointer',
              fontFamily: 'inherit',
              letterSpacing: '0.8px',
            }}
          >
            CANCEL
          </button>

          <button
            type="button"
            disabled={Boolean(actionLoading)}
            onClick={() => onConfirmDelete(invite)}
            style={{
              backgroundColor: 'rgba(220, 38, 38, 0.22)',
              color: '#fecaca',
              border: '1px solid rgba(248, 113, 113, 0.55)',
              borderRadius: '6px',
              padding: '6px 12px',
              fontSize: '10px',
              fontWeight: 700,
              cursor: 'pointer',
              fontFamily: 'inherit',
              letterSpacing: '0.8px',
            }}
          >
            {actionLoading === invite.id ? 'DELETING...' : 'DELETE'}
          </button>
        </div>
      </div>
    </div>
  );
}
