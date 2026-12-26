import React from 'react';
import { MessageIcon, EmailIcon } from '@/components/icons';
import type { StaffMember } from './StaffBottomSheet';
import { formatStaffDate } from './staff.types';

interface StaffCardProps {
  staff: StaffMember;
  isSelfCard: boolean;
  isPrimaryOwner: boolean;
  onSelect: (staff: StaffMember) => void;
  onOpenChat: (staff: StaffMember, e: React.MouseEvent) => void;
  onSendMail: (staff: StaffMember, e: React.MouseEvent) => void;
}

export const StaffCard: React.FC<StaffCardProps> = ({
  staff,
  isSelfCard,
  isPrimaryOwner,
  onSelect,
  onOpenChat,
  onSendMail,
}) => {
  const isInactive = staff.status === 'INACTIVE' || staff.status === 'BLOCKED';
  const hasDesignation = Boolean(staff.designation && staff.designation.trim());
  const displayRole = staff.role.replace(/_/g, ' ');

  return (
    <div
      style={{
        backgroundColor: '#09090b',
        border: isSelfCard ? '1px solid #27272a' : '1px solid #1f1f23',
        borderRadius: '12px',
        padding: '14px',
        display: 'flex',
        flexDirection: 'column',
        gap: '12px',
        boxSizing: 'border-box',
        opacity: isInactive ? 0.6 : 1,
        transition: 'border-color 0.2s ease, background-color 0.2s ease',
      }}
    >
      <div
        onClick={() => onSelect(staff)}
        style={{
          display: 'flex',
          gap: '12px',
          alignItems: 'flex-start',
          cursor: 'pointer',
        }}
        title="Click to view full profile & manage staff"
      >
        {staff.avatar_url ? (
          <img
            src={staff.avatar_url}
            alt={staff.name}
            style={{
              width: '42px',
              height: '42px',
              borderRadius: '50%',
              objectFit: 'cover',
              border: '1px solid #27272a',
              flexShrink: 0,
            }}
          />
        ) : (
          <div
            style={{
              width: '42px',
              height: '42px',
              borderRadius: '50%',
              backgroundColor: '#18181b',
              border: '1px solid #27272a',
              color: '#fff',
              fontSize: '13px',
              fontWeight: 'bold',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
              fontFamily: 'monospace',
            }}
          >
            {staff.name ? staff.name.slice(0, 2).toUpperCase() : 'ST'}
          </div>
        )}

        <div
          style={{
            flex: 1,
            minWidth: 0,
            display: 'flex',
            flexDirection: 'column',
            gap: '2px',
          }}
        >
          <div
            style={{
              fontSize: '15px',
              fontWeight: '800',
              color: '#ffffff',
              lineHeight: '1.2',
              wordBreak: 'break-word',
              fontFamily: 'system-ui, -apple-system, sans-serif',
              letterSpacing: '0.2px',
            }}
          >
            {staff.name || 'UNNAMED STAFF'}
          </div>

          <div
            style={{
              fontSize: '11px',
              fontWeight: '600',
              color: hasDesignation ? '#d4d4d8' : '#52525b',
              fontFamily: 'system-ui, -apple-system, sans-serif',
            }}
          >
            {hasDesignation ? staff.designation : 'No Designation Set'}
          </div>

          <div
            style={{
              fontSize: '11px',
              color: '#a1a1aa',
              fontFamily: 'monospace',
              wordBreak: 'break-all',
              overflowWrap: 'anywhere',
              lineHeight: '1.3',
              marginTop: '1px',
            }}
          >
            {staff.email}
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              marginTop: '3px',
            }}
          >
            <span
              style={{
                display: 'inline-block',
                backgroundColor: '#121215',
                color:
                  isPrimaryOwner && staff.role === 'SUPER_ADMIN'
                    ? '#38bdf8'
                    : '#a1a1aa',
                border:
                  isPrimaryOwner && staff.role === 'SUPER_ADMIN'
                    ? '1px solid #0284c7'
                    : '1px solid #27272a',
                borderRadius: '4px',
                padding: '1px 6px',
                fontSize: '8px',
                fontWeight: '700',
                fontFamily: 'monospace',
                letterSpacing: '0.5px',
              }}
            >
              {displayRole}
            </span>

            {isSelfCard && (
              <span
                style={{
                  display: 'inline-block',
                  backgroundColor: '#0c1924',
                  color: '#38bdf8',
                  border: '1px solid #0369a1',
                  borderRadius: '4px',
                  padding: '1px 6px',
                  fontSize: '8px',
                  fontWeight: '700',
                  fontFamily: 'monospace',
                  letterSpacing: '0.5px',
                }}
              >
                YOU
              </span>
            )}

            {isPrimaryOwner && staff.is_owner && (
              <span
                style={{
                  display: 'inline-block',
                  backgroundColor: '#1c1917',
                  color: '#f59e0b',
                  border: '1px solid #b45309',
                  borderRadius: '4px',
                  padding: '1px 6px',
                  fontSize: '8px',
                  fontWeight: '700',
                  fontFamily: 'monospace',
                  letterSpacing: '0.5px',
                }}
              >
                OWNER
              </span>
            )}
          </div>
        </div>
      </div>

      {!isSelfCard && (
        <div
          style={{
            display: 'flex',
            justifyContent: 'flex-end',
            alignItems: 'center',
            gap: '16px',
            marginTop: '2px',
          }}
        >
          <button
            type="button"
            onClick={(e) => onOpenChat(staff, e)}
            title="Direct Message"
            style={{
              backgroundColor: 'transparent',
              border: 'none',
              padding: '4px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              filter: 'brightness(0) invert(1)',
            }}
          >
            <MessageIcon style={{ width: '16px', height: '16px' }} />
          </button>

          <button
            type="button"
            onClick={(e) => onSendMail(staff, e)}
            title="Send Email"
            style={{
              backgroundColor: 'transparent',
              border: 'none',
              padding: '4px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              filter: 'brightness(0) invert(1)',
            }}
          >
            <EmailIcon style={{ width: '16px', height: '16px' }} />
          </button>
        </div>
      )}

      <div
        style={{
          height: '1px',
          backgroundColor: '#18181b',
          width: '100%',
        }}
      />

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, 1fr)',
          gap: '4px',
        }}
      >
        <div style={{ textAlign: 'left' }}>
          <div
            style={{
              fontSize: '8px',
              color: '#52525b',
              fontFamily: 'monospace',
              textTransform: 'uppercase',
              letterSpacing: '0.5px',
            }}
          >
            JOINED
          </div>
          <div
            style={{
              fontSize: '10px',
              color: '#a1a1aa',
              fontFamily: 'monospace',
              marginTop: '2px',
            }}
          >
            {formatStaffDate(staff.created_at)}
          </div>
        </div>

        <div style={{ textAlign: 'center' }}>
          <div
            style={{
              fontSize: '8px',
              color: '#52525b',
              fontFamily: 'monospace',
              textTransform: 'uppercase',
              letterSpacing: '0.5px',
            }}
          >
            HIRED AT
          </div>
          <div
            style={{
              fontSize: '10px',
              color: '#a1a1aa',
              fontFamily: 'monospace',
              marginTop: '2px',
            }}
          >
            {formatStaffDate(staff.hired_at)}
          </div>
        </div>

        <div style={{ textAlign: 'right' }}>
          <div
            style={{
              fontSize: '8px',
              color: '#52525b',
              fontFamily: 'monospace',
              textTransform: 'uppercase',
              letterSpacing: '0.5px',
            }}
          >
            UPDATED AT
          </div>
          <div
            style={{
              fontSize: '10px',
              color: '#a1a1aa',
              fontFamily: 'monospace',
              marginTop: '2px',
            }}
          >
            {formatStaffDate(staff.updated_at)}
          </div>
        </div>
      </div>
    </div>
  );
};
