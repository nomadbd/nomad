import React, { useMemo } from 'react';
import { CloseIcon, CheckIcon } from '@/components/icons';

export interface NotificationUserProfile {
  id: string;
  email?: string;
  name?: string;
  role?: string;
}

interface Props {
  isOpen: boolean;
  onClose: () => void;
  allUsers: NotificationUserProfile[];
  selectedUserIds: string[];
  onToggleUser: (id: string) => void;
  onSetSelectedUserIds: React.Dispatch<React.SetStateAction<string[]>>;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  roleFilter: string;
  onRoleFilterChange: (value: string) => void;
}

const mutedText = '#9A9AA2';
const softText = '#C4C4CC';

export default function RecipientPickerModal({
  isOpen,
  onClose,
  allUsers,
  selectedUserIds,
  onToggleUser,
  onSetSelectedUserIds,
  searchQuery,
  onSearchChange,
  roleFilter,
  onRoleFilterChange,
}: Props) {
  const filteredUsers = useMemo(() => {
    return allUsers.filter((user) => {
      const userRole = (user.role || '').toUpperCase();

      if (roleFilter !== 'ALL') {
        if (roleFilter === 'INTERNAL') {
          if (!['ADMIN', 'MANAGER', 'STAFF'].includes(userRole)) return false;
        } else if (userRole !== roleFilter) {
          return false;
        }
      }

      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const name = (user.name || '').toLowerCase();
        const email = (user.email || '').toLowerCase();
        const id = user.id.toLowerCase();
        return name.includes(query) || email.includes(query) || id.includes(query);
      }

      return true;
    });
  }, [allUsers, roleFilter, searchQuery]);

  const isAllFilteredSelected = useMemo(() => {
    if (filteredUsers.length === 0) return false;
    return filteredUsers.every((u) => selectedUserIds.includes(u.id));
  }, [filteredUsers, selectedUserIds]);

  const toggleSelectAllFiltered = () => {
    const filteredIds = filteredUsers.map((u) => u.id);
    if (isAllFilteredSelected) {
      onSetSelectedUserIds((prev) => prev.filter((id) => !filteredIds.includes(id)));
    } else {
      onSetSelectedUserIds((prev) => Array.from(new Set([...prev, ...filteredIds])));
    }
  };

  if (!isOpen) return null;

  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        background: '#050507',
        zIndex: 150,
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <div
        style={{
          padding: '16px 20px',
          borderBottom: '1px solid #222228',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <span
          style={{
            fontSize: '10.5px',
            fontWeight: '700',
            letterSpacing: '1.5px',
          }}
        >
          RECIPIENTS
        </span>
        <button
          type="button"
          onClick={onClose}
          style={{
            background: 'transparent',
            border: 'none',
            color: '#FFF',
            padding: '4px',
            cursor: 'pointer',
          }}
        >
          <CloseIcon style={{ width: 13, height: 13 }} />
        </button>
      </div>

      <div
        style={{
          padding: '14px 20px',
          borderBottom: '1px solid #1C1C22',
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
        }}
      >
        <input
          type="text"
          placeholder="Search..."
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          style={{
            width: '100%',
            background: '#0E0E12',
            border: '1px solid #2A2A32',
            borderRadius: '6px',
            padding: '8px 12px',
            color: '#FFF',
            fontSize: '12px',
            outline: 'none',
          }}
        />

        <div style={{ display: 'flex', gap: '6px', overflowX: 'auto' }}>
          {['ALL', 'CUSTOMER', 'PARTNER', 'INTERNAL'].map((role) => {
            const active = roleFilter === role;
            return (
              <button
                key={role}
                type="button"
                onClick={() => onRoleFilterChange(role)}
                style={{
                  padding: '4px 10px',
                  fontSize: '9.5px',
                  fontWeight: '700',
                  borderRadius: '12px',
                  background: active ? '#16161C' : 'transparent',
                  color: active ? '#FFF' : softText,
                  border: `1px solid ${active ? '#FFF' : '#2A2A32'}`,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                }}
              >
                {role}
              </button>
            );
          })}
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            paddingTop: '2px',
          }}
        >
          <span
            style={{
              fontSize: '9.5px',
              color: softText,
              letterSpacing: '1px',
              fontWeight: '600',
            }}
          >
            {filteredUsers.length} FOUND
          </span>
          <button
            type="button"
            onClick={toggleSelectAllFiltered}
            style={{
              background: 'transparent',
              border: 'none',
              color: isAllFilteredSelected ? '#FFFFFF' : softText,
              fontSize: '9.5px',
              fontWeight: '700',
              letterSpacing: '1.5px',
              cursor: 'pointer',
              padding: '2px 0',
            }}
          >
            {isAllFilteredSelected
              ? 'DESELECT ALL'
              : `SELECT ALL (${filteredUsers.length})`}
          </button>
        </div>
      </div>

      <div
        className="sheet-scroll"
        style={{ flex: 1, overflowY: 'auto', padding: '8px 20px' }}
      >
        {filteredUsers.map((user) => {
          const isSelected = selectedUserIds.includes(user.id);
          return (
            <div
              key={user.id}
              onClick={() => onToggleUser(user.id)}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '10px 0',
                borderBottom: '1px solid #18181E',
                cursor: 'pointer',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                }}
              >
                <div
                  style={{
                    width: '15px',
                    height: '15px',
                    borderRadius: '3px',
                    border: `1px solid ${isSelected ? '#FFF' : '#4A4A54'}`,
                    background: isSelected ? '#FFF' : 'transparent',
                    color: '#000',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {isSelected && <CheckIcon style={{ width: 9, height: 9 }} />}
                </div>
                <div>
                  <span
                    style={{
                      fontSize: '12px',
                      fontWeight: '500',
                      color: isSelected ? '#FFF' : '#D4D4DC',
                      display: 'block',
                    }}
                  >
                    {user.name || 'Unnamed User'}
                  </span>
                  <span style={{ fontSize: '10px', color: mutedText }}>
                    {user.email || user.id}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div
        style={{
          padding: '14px 20px',
          borderTop: '1px solid #222228',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <span style={{ fontSize: '11px', color: softText }}>
          {selectedUserIds.length} selected
        </span>
        <button
          type="button"
          onClick={onClose}
          style={{
            padding: '8px 20px',
            background: '#FFF',
            color: '#000',
            fontWeight: '700',
            fontSize: '10px',
            letterSpacing: '1px',
            border: 'none',
            borderRadius: '4px',
            cursor: 'pointer',
          }}
        >
          DONE
        </button>
      </div>
    </div>
  );
}
