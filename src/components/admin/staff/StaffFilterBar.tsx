import React from 'react';
import type { RoleOption } from './staff.types';

interface StaffFilterBarProps {
  isFilterOpen: boolean;
  rolesList: RoleOption[];
  roleFilter: string;
  onSelectRole: (value: string) => void;
}

export const StaffFilterBar: React.FC<StaffFilterBarProps> = ({
  isFilterOpen,
  rolesList,
  roleFilter,
  onSelectRole,
}) => {
  return (
    <div className={`filter-expand-wrapper ${isFilterOpen ? 'open' : ''}`}>
      <div className="filter-expand-content">
        <div
          className="animate-fade-in no-scrollbar"
          style={{
            display: 'flex',
            gap: '8px',
            overflowX: 'auto',
            paddingBottom: '2px',
            alignItems: 'center',
          }}
        >
          {rolesList.map((item) => {
            const isActive = roleFilter === item.value;
            return (
              <button
                key={item.value}
                type="button"
                onClick={() => onSelectRole(item.value)}
                className="apple-button-press"
                style={{
                  backgroundColor: isActive ? '#ffffff' : '#09090b',
                  color: isActive ? '#000000' : '#a1a1aa',
                  border: isActive ? '1px solid #ffffff' : '1px solid #27272a',
                  borderRadius: '20px',
                  padding: '6px 14px',
                  fontSize: '10px',
                  fontWeight: '700',
                  fontFamily: 'monospace',
                  letterSpacing: '0.5px',
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                  transition: 'all 0.25s cubic-bezier(0.16, 1, 0.3, 1)',
                }}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
