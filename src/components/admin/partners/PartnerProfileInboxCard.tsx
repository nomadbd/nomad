import React from 'react';
import {
  ACTION_STATUSES,
  InvitePrefillPayload,
  PartnerProfileItem,
  ProfileReviewStatus,
} from './partnerProfileInboxTypes';

interface PartnerProfileInboxCardProps {
  item: PartnerProfileItem;
  noteValue: string;
  isBusy: boolean;
  onNoteChange: (profileId: string, value: string) => void;
  onSaveNotes: (profileId: string) => void;
  onStatusChange: (profileId: string, nextStatus: ProfileReviewStatus) => void;
  onStartInvite: (payload: InvitePrefillPayload) => void;
}

export const PartnerProfileInboxCard: React.FC<PartnerProfileInboxCardProps> = ({
  item,
  noteValue,
  isBusy,
  onNoteChange,
  onSaveNotes,
  onStatusChange,
  onStartInvite,
}) => {
  return (
    <div
      style={{
        backgroundColor: '#050505',
        border: '1px solid #1f1f23',
        borderRadius: '6px',
        padding: '12px',
        display: 'flex',
        flexDirection: 'column',
        gap: '10px',
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          gap: '10px',
          flexWrap: 'wrap',
        }}
      >
        <div>
          <div
            style={{
              fontSize: '12px',
              fontWeight: 700,
              color: '#ffffff',
            }}
          >
            {item.full_name}
          </div>
          <div
            style={{
              fontSize: '11px',
              color: '#a1a1aa',
              marginTop: '2px',
            }}
          >
            {item.email}
            {item.phone ? ` · ${item.phone}` : ''}
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span
            style={{
              fontSize: '10px',
              padding: '2px 8px',
              borderRadius: '4px',
              border: '1px solid #27272a',
              backgroundColor: '#111113',
              color: '#ffffff',
              fontWeight: 700,
            }}
          >
            {item.status}
          </span>
          <span style={{ fontSize: '10px', color: '#71717a' }}>
            /{item.preferred_slug}
          </span>
        </div>
      </div>

      <div
        style={{
          fontSize: '11px',
          color: '#d4d4d8',
          lineHeight: 1.5,
        }}
      >
        {(item.platform_name || item.platform_url) && (
          <div>
            <strong>Platform:</strong> {item.platform_name || 'N/A'} (
            {item.channel_type || 'OTHER'})
            {item.platform_url ? (
              <>
                {' — '}
                <a
                  href={item.platform_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    color: '#93c5fd',
                    textDecoration: 'underline',
                    wordBreak: 'break-all',
                  }}
                >
                  {item.platform_url}
                </a>
              </>
            ) : null}
          </div>
        )}
        {(item.audience_size || item.location) && (
          <div style={{ color: '#a1a1aa', marginTop: '2px' }}>
            {item.audience_size ? `Reach: ${item.audience_size}` : ''}
            {item.audience_size && item.location ? ' · ' : ''}
            {item.location ? `Location: ${item.location}` : ''}
          </div>
        )}
        {item.notes && (
          <div style={{ color: '#a1a1aa', marginTop: '4px' }}>
            <strong>Notes:</strong> {item.notes}
          </div>
        )}
      </div>

      <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
        <input
          type="text"
          placeholder="Admin internal note..."
          value={noteValue}
          onChange={(e) => onNoteChange(item.id, e.target.value)}
          style={{
            flex: 1,
            backgroundColor: '#09090b',
            border: '1px solid #27272a',
            borderRadius: '4px',
            padding: '6px 10px',
            color: '#ffffff',
            fontSize: '11px',
            fontFamily: 'inherit',
            outline: 'none',
          }}
        />
        <button
          type="button"
          disabled={isBusy}
          onClick={() => onSaveNotes(item.id)}
          style={{
            backgroundColor: '#18181b',
            border: '1px solid #27272a',
            color: '#ffffff',
            fontSize: '10px',
            fontWeight: 700,
            padding: '6px 10px',
            borderRadius: '4px',
            cursor: isBusy ? 'not-allowed' : 'pointer',
          }}
        >
          SAVE NOTE
        </button>
      </div>

      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '8px',
          flexWrap: 'wrap',
          paddingTop: '4px',
          borderTop: '1px solid #141417',
        }}
      >
        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
          {ACTION_STATUSES.map((st) => (
            <button
              key={st}
              type="button"
              disabled={isBusy || item.status === st}
              onClick={() => onStatusChange(item.id, st)}
              style={{
                backgroundColor: item.status === st ? '#27272a' : 'transparent',
                border: '1px solid #27272a',
                color: item.status === st ? '#ffffff' : '#a1a1aa',
                fontSize: '9px',
                fontWeight: 700,
                padding: '4px 8px',
                borderRadius: '4px',
                cursor: isBusy || item.status === st ? 'default' : 'pointer',
              }}
            >
              {st}
            </button>
          ))}
        </div>

        <button
          type="button"
          disabled={isBusy}
          onClick={() =>
            onStartInvite({
              profileRecordId: item.id,
              partnerId: item.invited_partner_id,
              recipientName: item.full_name,
              email: item.email,
              phone: item.phone || '',
              preferredSlug: item.preferred_slug,
              isProfileSubmitted: true,
            })
          }
          style={{
            backgroundColor: '#ffffff',
            border: '1px solid #ffffff',
            color: '#000000',
            fontSize: '10px',
            fontWeight: 700,
            padding: '6px 12px',
            borderRadius: '4px',
            cursor: isBusy ? 'not-allowed' : 'pointer',
          }}
        >
          SEND FINAL INVITE
        </button>
      </div>
    </div>
  );
};
