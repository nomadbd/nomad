import React from 'react';
import type { AssignableRoleOption, EmailCheckInfo } from './staff.types';

interface AppointMemberModalProps {
  isOpen: boolean;
  newEmail: string;
  newName: string;
  newDesignation: string;
  newRole: string;
  checkingEmail: boolean;
  emailCheckInfo: EmailCheckInfo | null;
  assignableRoles: AssignableRoleOption[];
  requiresRoleConfirmation: boolean;
  adminConfirmInput: string;
  isSubmitDisabled: boolean;
  actionLoading: boolean;
  onEmailChange: (value: string) => void;
  onNameChange: (value: string) => void;
  onDesignationChange: (value: string) => void;
  onRoleSelect: (roleKey: string) => void;
  onConfirmInputChange: (value: string) => void;
  onSubmit: (e: React.FormEvent) => void;
  onCancel: () => void;
}

export const AppointMemberModal: React.FC<AppointMemberModalProps> = ({
  isOpen,
  newEmail,
  newName,
  newDesignation,
  newRole,
  checkingEmail,
  emailCheckInfo,
  assignableRoles,
  requiresRoleConfirmation,
  adminConfirmInput,
  isSubmitDisabled,
  actionLoading,
  onEmailChange,
  onNameChange,
  onDesignationChange,
  onRoleSelect,
  onConfirmInputChange,
  onSubmit,
  onCancel,
}) => {
  if (!isOpen) return null;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.85)',
        backdropFilter: 'blur(6px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1000,
        padding: '16px',
      }}
    >
      <div
        style={{
          backgroundColor: '#09090b',
          border: '1px solid #27272a',
          borderRadius: '16px',
          padding: '20px',
          width: '100%',
          maxWidth: '360px',
          boxSizing: 'border-box',
        }}
      >
        <h3
          style={{
            margin: '0 0 16px 0',
            fontSize: '12px',
            fontWeight: '800',
            letterSpacing: '1px',
            color: '#fff',
            textTransform: 'uppercase',
            fontFamily: 'monospace',
          }}
        >
          APPOINT MEMBER
        </h3>

        <form
          onSubmit={onSubmit}
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
          }}
        >
          <div>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '4px',
              }}
            >
              <label
                style={{
                  fontSize: '9px',
                  color: '#71717a',
                  fontFamily: 'monospace',
                  textTransform: 'uppercase',
                }}
              >
                EMAIL
              </label>
              {checkingEmail && (
                <span
                  style={{
                    fontSize: '8px',
                    color: '#a1a1aa',
                    fontFamily: 'monospace',
                  }}
                >
                  CHECKING...
                </span>
              )}
              {!checkingEmail && emailCheckInfo && (
                <span
                  style={{
                    fontSize: '8px',
                    fontWeight: '700',
                    fontFamily: 'monospace',
                    color: emailCheckInfo.found ? '#f59e0b' : '#10b981',
                  }}
                >
                  {emailCheckInfo.found
                    ? `${emailCheckInfo.role} (OVERRIDE)`
                    : 'NEW ACCOUNT'}
                </span>
              )}
            </div>
            <input
              type="email"
              placeholder="name@company.com"
              value={newEmail}
              onChange={(e) => onEmailChange(e.target.value)}
              required
              style={{
                width: '100%',
                backgroundColor: '#121215',
                border: '1px solid #27272a',
                borderRadius: '8px',
                color: '#fff',
                padding: '10px 12px',
                fontSize: '12px',
                fontFamily: 'monospace',
                outline: 'none',
                boxSizing: 'border-box',
              }}
            />
          </div>

          <div>
            <label
              style={{
                display: 'block',
                fontSize: '9px',
                color: '#71717a',
                fontFamily: 'monospace',
                marginBottom: '4px',
                textTransform: 'uppercase',
              }}
            >
              FULL NAME
            </label>
            <input
              type="text"
              placeholder="e.g. Md Toha Ali"
              value={newName}
              onChange={(e) => onNameChange(e.target.value)}
              required
              style={{
                width: '100%',
                backgroundColor: '#121215',
                border: '1px solid #27272a',
                borderRadius: '8px',
                color: '#fff',
                padding: '10px 12px',
                fontSize: '12px',
                fontFamily: 'monospace',
                outline: 'none',
                boxSizing: 'border-box',
              }}
            />
          </div>

          <div>
            <label
              style={{
                display: 'block',
                fontSize: '9px',
                color: '#71717a',
                fontFamily: 'monospace',
                marginBottom: '4px',
                textTransform: 'uppercase',
              }}
            >
              DESIGNATION
            </label>
            <input
              type="text"
              placeholder="e.g. Operations Lead"
              value={newDesignation}
              onChange={(e) => onDesignationChange(e.target.value)}
              style={{
                width: '100%',
                backgroundColor: '#121215',
                border: '1px solid #27272a',
                borderRadius: '8px',
                color: '#fff',
                padding: '10px 12px',
                fontSize: '12px',
                fontFamily: 'monospace',
                outline: 'none',
                boxSizing: 'border-box',
              }}
            />
          </div>

          <div>
            <label
              style={{
                display: 'block',
                fontSize: '9px',
                color: '#71717a',
                fontFamily: 'monospace',
                marginBottom: '6px',
                textTransform: 'uppercase',
              }}
            >
              ROLE
            </label>
            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
              {assignableRoles.map((item) => {
                const isSelected = newRole === item.roleKey;
                const isHighRole =
                  item.roleKey === 'ADMIN' || item.roleKey === 'SUPER_ADMIN';
                return (
                  <button
                    key={item.roleKey}
                    type="button"
                    onClick={() => onRoleSelect(item.roleKey)}
                    style={{
                      flex: '1 1 45%',
                      backgroundColor: isSelected
                        ? 'rgba(255, 255, 255, 0.08)'
                        : '#121215',
                      color: isSelected
                        ? isHighRole
                          ? '#f87171'
                          : '#ffffff'
                        : '#71717a',
                      border: isSelected
                        ? isHighRole
                          ? '1px solid #ef4444'
                          : '1px solid #ffffff'
                        : '1px solid #27272a',
                      borderRadius: '50px',
                      padding: '8px 0',
                      fontSize: '10px',
                      fontWeight: '700',
                      fontFamily: 'monospace',
                      cursor: 'pointer',
                      transition: 'all 0.15s ease',
                      textAlign: 'center',
                    }}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>

          {requiresRoleConfirmation && (
            <div>
              <label
                style={{
                  display: 'block',
                  fontSize: '9px',
                  color: '#ef4444',
                  fontFamily: 'monospace',
                  marginBottom: '4px',
                  textTransform: 'uppercase',
                  fontWeight: 'bold',
                }}
              >
                TYPE "{newRole}" TO CONFIRM
              </label>
              <input
                type="text"
                placeholder={newRole}
                value={adminConfirmInput}
                onChange={(e) => onConfirmInputChange(e.target.value)}
                style={{
                  width: '100%',
                  backgroundColor: 'rgba(239, 68, 68, 0.05)',
                  border: '1px solid #ef4444',
                  borderRadius: '8px',
                  color: '#ffffff',
                  padding: '10px 12px',
                  fontSize: '11px',
                  fontFamily: 'monospace',
                  outline: 'none',
                  boxSizing: 'border-box',
                  letterSpacing: '1px',
                }}
              />
            </div>
          )}

          <div style={{ display: 'flex', gap: '8px', marginTop: '6px' }}>
            <button
              type="submit"
              disabled={isSubmitDisabled}
              style={{
                flex: 1,
                backgroundColor: isSubmitDisabled
                  ? 'rgba(255, 255, 255, 0.1)'
                  : '#ffffff',
                color: isSubmitDisabled ? '#71717a' : '#000000',
                border: 'none',
                borderRadius: '8px',
                padding: '12px',
                fontWeight: 'bold',
                fontSize: '11px',
                fontFamily: 'monospace',
                cursor: isSubmitDisabled ? 'not-allowed' : 'pointer',
                letterSpacing: '0.5px',
                transition: 'all 0.15s ease',
              }}
            >
              {actionLoading ? 'APPOINTING...' : 'CONFIRM'}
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
                padding: '12px',
                fontSize: '11px',
                fontFamily: 'monospace',
                cursor: 'pointer',
              }}
            >
              CANCEL
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
