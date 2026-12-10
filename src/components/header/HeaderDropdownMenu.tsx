import React from 'react';
import { toCategorySlug } from '@/App';
import { CategoryItem, PolicyNavItem } from './types';

interface HeaderDropdownMenuProps {
  isPolicyView: boolean;
  isCategoryView: boolean;
  policyItems: PolicyNavItem[];
  categories: CategoryItem[];
  isPolicyMenuOpen: boolean;
  isCategoryMenuOpen: boolean;
  measuredMenuHeight: number;
  policyMenuInnerRef: React.RefObject<HTMLDivElement | null>;
  categoryMenuInnerRef: React.RefObject<HTMLDivElement | null>;
  activePolicySlug: string;
  currentCategory: string;
  onSelectPolicy: (slug: string) => void;
  onSelectCategory: (targetSlug: string) => void;
}

export const HeaderDropdownMenu: React.FC<HeaderDropdownMenuProps> = ({
  isPolicyView,
  isCategoryView,
  policyItems,
  categories,
  isPolicyMenuOpen,
  isCategoryMenuOpen,
  measuredMenuHeight,
  policyMenuInnerRef,
  categoryMenuInnerRef,
  activePolicySlug,
  currentCategory,
  onSelectPolicy,
  onSelectCategory,
}) => {
  return (
    <>
      {isPolicyView && policyItems.length > 0 && (
        <div
          aria-hidden={!isPolicyMenuOpen}
          style={{
            height: isPolicyMenuOpen ? `${measuredMenuHeight}px` : '0px',
            opacity: isPolicyMenuOpen ? 1 : 0,
            transform: isPolicyMenuOpen
              ? 'translateY(0)'
              : 'translateY(-6px)',
            overflow: 'hidden',
            backgroundColor: '#0a0a0a',
            borderTop: isPolicyMenuOpen
              ? '1px solid rgba(255, 255, 255, 0.08)'
              : '1px solid rgba(255, 255, 255, 0)',
            pointerEvents: isPolicyMenuOpen ? 'auto' : 'none',
            transition:
              'height 0.36s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.25s ease, transform 0.36s cubic-bezier(0.22, 1, 0.36, 1), border-color 0.25s ease',
          }}
        >
          <div
            ref={policyMenuInnerRef}
            style={{
              padding: '10px 28px',
              display: 'flex',
              flexDirection: 'column',
              gap: '6px',
              boxSizing: 'border-box',
            }}
          >
            {policyItems.map((item) => {
              const isSelected = item.slug === activePolicySlug;
              return (
                <button
                  key={item.slug}
                  type="button"
                  tabIndex={isPolicyMenuOpen ? 0 : -1}
                  onClick={() => onSelectPolicy(item.slug)}
                  style={{
                    background: 'none',
                    border: 'none',
                    padding: '8px 0',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    color: isSelected ? '#ffffff' : '#c4c4c4',
                    fontWeight: isSelected ? '700' : '400',
                    fontSize: '12px',
                    letterSpacing: '0.12em',
                    textTransform: 'uppercase',
                    cursor: 'pointer',
                    textAlign: 'left',
                  }}
                >
                  <span>{item.title}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {isCategoryView && categories.length > 0 && (
        <div
          aria-hidden={!isCategoryMenuOpen}
          style={{
            height: isCategoryMenuOpen ? `${measuredMenuHeight}px` : '0px',
            opacity: isCategoryMenuOpen ? 1 : 0,
            transform: isCategoryMenuOpen
              ? 'translateY(0)'
              : 'translateY(-6px)',
            overflow: 'hidden',
            backgroundColor: '#0a0a0a',
            borderTop: isCategoryMenuOpen
              ? '1px solid rgba(255, 255, 255, 0.08)'
              : '1px solid rgba(255, 255, 255, 0)',
            pointerEvents: isCategoryMenuOpen ? 'auto' : 'none',
            transition:
              'height 0.36s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.25s ease, transform 0.36s cubic-bezier(0.22, 1, 0.36, 1), border-color 0.25s ease',
          }}
        >
          <div
            ref={categoryMenuInnerRef}
            style={{
              padding: '10px 20px',
              display: 'flex',
              flexDirection: 'column',
              gap: '6px',
              boxSizing: 'border-box',
            }}
          >
            {categories.map((cat) => {
              const targetSlug = cat.slug || toCategorySlug(cat.name);
              const isSelected =
                cat.name.toLowerCase() === currentCategory.toLowerCase();
              return (
                <button
                  key={targetSlug}
                  type="button"
                  tabIndex={isCategoryMenuOpen ? 0 : -1}
                  onClick={() => onSelectCategory(targetSlug)}
                  style={{
                    background: 'none',
                    border: 'none',
                    padding: '8px 0',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    color: isSelected ? '#ffffff' : '#b3b3b3',
                    fontWeight: isSelected ? '700' : '400',
                    fontSize: '12px',
                    letterSpacing: '0.14em',
                    textTransform: 'uppercase',
                    cursor: 'pointer',
                    textAlign: 'left',
                  }}
                >
                  <span>{cat.name}</span>
                  <span style={{ fontFamily: 'monospace', color: '#777' }}>
                    ({cat.count})
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </>
  );
};
