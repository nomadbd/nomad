import React from 'react';
import {
  InviteLinkRecord,
  formatCreatedDateTime,
  formatCreatorNameAndDesignation,
  getInviteUsageLabel,
} from './partnerInviteHelpers';
import { CreatorAvatar } from './CreatorAvatar';

function ShareIcon() {
  return (
    <svg
      width="12"
      height="12"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="18" cy="5" r="3" />
      <circle cx="6" cy="12" r="3" />
      <circle cx="18" cy="19" r="3" />
      <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
      <line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
    </svg>
  );
}

interface InviteLinksSectionProps {
  invites: InviteLinkRecord[];
  loading: boolean;
  errorMessage: string | null;
  actionLoading: string | null;
  sharedToken: string | null;
  onShareInvite: (e: React.MouseEvent, invite: InviteLinkRecord) => void;
  onToggleBlock: (invite: InviteLinkRecord) => void;
  onRequestDelete: (invite: InviteLinkRecord) => void;
}

export function InviteLinksSection({
  invites,
  loading,
  errorMessage,
  actionLoading,
  sharedToken,
  onShareInvite,
  onToggleBlock,
  onRequestDelete,
}: InviteLinksSectionProps) {
  if (loading) return null;

  if (errorMessage) {
    return (
      <div
        style={{
          backgroundColor: '#110505',
          border: '1px solid #441111',
          color: '#ff6b6b',
          padding: '12px',
          borderRadius: '6px',
          fontSize: '11px',
          fontFamily: 'monospace',
        }}
      >
        ERROR: {errorMessage}
      </div>
    );
  }

  return (
    <div
      style={{
        backgroundColor: '#09090b',
        border: '1px solid #27272a',
        borderRadius: '10px',
        padding: '14px',
        display: 'flex',
        flexDirection: 'column',
        gap: '10px',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '8px',
          fontSize: '10px',
          letterSpacing: '1.1px',
          textTransform: 'uppercase',
          color: '#d4d4d8',
          fontWeight: 700,
        }}
      >
        <span style={{ whiteSpace: 'nowrap' }}>INVITES ({invites.length})</span>
        <span style={{ color: '#d4d4d8', whiteSpace: 'nowrap' }}>LOCKED & 1X</span>
      </div>

      {invites.length === 0 ? (
        <div
          style={{
            fontSize: '11px',
            color: '#d4d4d8',
            padding: '12px 0',
            textAlign: 'center',
          }}
        >
          NO INVITE LINKS FOUND.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {invites.map((invite) => {
            const badge = getInviteUsageLabel(invite);
            const creatorInfo = formatCreatorNameAndDesignation(invite.creator);
            const isBlocked = invite.is_active === false || invite.status === 'blocked';
            const shortToken =
              invite.token.length > 10
                ? `/invite/${invite.token.slice(0, 6)}...`
                : `/invite/${invite.token}`;

            return (
              <div
                key={invite.id}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '7px',
                  padding: '10px 12px',
                  borderRadius: '8px',
                  backgroundColor: '#050507',
                  border: '1px solid rgba(255,255,255,0.12)',
                  fontSize: '11px',
                  color: '#d4d4d8',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '8px',
                    flexWrap: 'wrap',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <span style={{ color: '#f4f4f5', fontWeight: 700 }}>{shortToken}</span>
                    <span
                      style={{
                        fontSize: '9px',
                        padding: '2px 7px',
                        borderRadius: '9999px',
                        color: badge.color,
                        border: `1px solid ${badge.border}`,
                        backgroundColor: badge.bg,
                        letterSpacing: '0.8px',
                        fontWeight: 700,
                      }}
                    >
                      {badge.label}
                    </span>
                    {invite.blocked_attempts > 0 && (
                      <span
                        style={{
                          fontSize: '9px',
                          color: '#f87171',
                          letterSpacing: '0.6px',
                          fontWeight: 700,
                        }}
                      >
                        BLOCKED TRIES: {invite.blocked_attempts}
                      </span>
                    )}
                  </div>
                </div>

                <div style={{ fontSize: '10px', color: '#d4d4d8' }}>
                  COMM: {invite.commission_rate ?? 0}% · DISC: {invite.discount_percent ?? 0}% ·
                  DEVICE:{' '}
                  {invite.locked_device_id
                    ? `${invite.locked_device_id.slice(0, 8)}...`
                    : 'NONE'}
                </div>

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    flexWrap: 'wrap',
                    paddingTop: '2px',
                  }}
                >
                  <button
                    type="button"
                    onClick={(e) => onShareInvite(e, invite)}
                    style={{
                      background: 'rgba(255,255,255,0.08)',
                      color: '#f4f4f5',
                      border: '1px solid rgba(255,255,255,0.22)',
                      borderRadius: '6px',
                      padding: '5px 10px',
                      fontSize: '9px',
                      fontWeight: 700,
                      cursor: 'pointer',
                      fontFamily: 'inherit',
                      letterSpacing: '0.9px',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px',
                    }}
                  >
                    <ShareIcon />
                    <span>{sharedToken === invite.token ? 'SHARED' : 'SHARE'}</span>
                  </button>

                  <button
                    type="button"
                    disabled={actionLoading === invite.id}
                    onClick={() => onToggleBlock(invite)}
                    style={{
                      background: isBlocked
                        ? 'rgba(52, 211, 153, 0.14)'
                        : 'rgba(248, 113, 113, 0.14)',
                      color: isBlocked ? '#6ee7b7' : '#fca5a5',
                      border: isBlocked
                        ? '1px solid rgba(52, 211, 153, 0.4)'
                        : '1px solid rgba(248, 113, 113, 0.4)',
                      borderRadius: '6px',
                      padding: '5px 10px',
                      fontSize: '9px',
                      fontWeight: 700,
                      cursor: 'pointer',
                      fontFamily: 'inherit',
                      letterSpacing: '0.9px',
                    }}
                  >
                    {actionLoading === invite.id ? '...' : isBlocked ? 'UNBLOCK' : 'BLOCK'}
                  </button>

                  <button
                    type="button"
                    disabled={actionLoading === invite.id}
                    onClick={() => onRequestDelete(invite)}
                    style={{
                      background: 'rgba(220, 38, 38, 0.14)',
                      color: '#fca5a5',
                      border: '1px solid rgba(220, 38, 38, 0.45)',
                      borderRadius: '6px',
                      padding: '5px 10px',
                      fontSize: '9px',
                      fontWeight: 700,
                      cursor: 'pointer',
                      fontFamily: 'inherit',
                      letterSpacing: '0.9px',
                    }}
                  >
                    {actionLoading === invite.id ? '...' : 'DELETE'}
                  </button>
                </div>

                <div
                  style={{
                    borderTop: '1px solid rgba(255,255,255,0.08)',
                    paddingTop: '6px',
                    marginTop: '1px',
                    fontSize: '10px',
                    color: '#d4d4d8',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '3px',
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
                    <span>BY:</span>
                    <CreatorAvatar
                      name={creatorInfo.name}
                      avatarUrl={creatorInfo.avatarUrl}
                      size={16}
                    />
                    <span style={{ color: '#f4f4f5', fontWeight: 700 }}>{creatorInfo.name}</span>
                    <span>·</span>
                    <span style={{ color: '#d4d4d8', fontWeight: 600 }}>
                      {creatorInfo.designation}
                    </span>
                  </div>
                  <div style={{ color: '#d4d4d8' }}>
                    TIME: {formatCreatedDateTime(invite.created_at)}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
