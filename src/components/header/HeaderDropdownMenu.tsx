import React from 'react';
import { toCategorySlug } from '@/App';
import { HEADER_CONSTANTS } from './header.constants';
import { getDropdownOuterStyle } from './header.styles';
import { CategoryItem, PolicyNavItem } from './types';

interface HeaderDropdownMenuProps {
  readonly isPolicyView: boolean;
  readonly isCategoryView: boolean;
  readonly policyItems: readonly PolicyNavItem[];
  readonly categories: readonly CategoryItem[];
  readonly isPolicyMenuOpen: boolean;
  readonly isCategoryMenuOpen: boolean;
  readonly measuredMenuHeight: number;
  readonly policyMenuInnerRef: React.RefObject<HTMLDivElement | null>;
  readonly categoryMenuInnerRef: React.RefObject<HTMLDivElement | null>;
  readonly activePolicySlug: string;
  readonly currentCategory: string;
  readonly onSelectPolicy: (slug: string) => void;
  readonly onSelectCategory: (targetSlug: string) => void;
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
          id={HEADER_CONSTANTS.POLICY_MENU_ID}
          aria-hidden={!isPolicyMenuOpen}
          style={getDropdownOuterStyle(isPolicyMenuOpen, measuredMenuHeight)}
        >
          <div
            ref={policyMenuInnerRef}
            style={{
              padding: '10px 28px',
              display: 'flex',
              flexDirection: 'column',
              gap: '6px',
              boxSizing: 'border-box',
              opacity: isPolicyMenuOpen ? 1 : 0,
              transform: isPolicyMenuOpen
                ? 'translate3d(0, 0, 0)'
                : 'translate3d(0, 6px, 0)',
              transition:
                'opacity 0.24s cubic-bezier(0.22, 1, 0.36, 1), transform 0.26s cubic-bezier(0.22, 1, 0.36, 1)',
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
                    transition: 'color 0.2s ease',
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
          id={HEADER_CONSTANTS.CATEGORY_MENU_ID}
          aria-hidden={!isCategoryMenuOpen}
          style={getDropdownOuterStyle(isCategoryMenuOpen, measuredMenuHeight)}
        >
          <div
            ref={categoryMenuInnerRef}
            style={{
              padding: '10px 20px',
              display: 'flex',
              flexDirection: 'column',
              gap: '6px',
              boxSizing: 'border-box',
              opacity: isCategoryMenuOpen ? 1 : 0,
              transform: isCategoryMenuOpen
                ? 'translate3d(0, 0, 0)'
                : 'translate3d(0, 6px, 0)',
              transition:
                'opacity 0.24s cubic-bezier(0.22, 1, 0.36, 1), transform 0.26s cubic-bezier(0.22, 1, 0.36, 1)',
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
                    transition: 'color 0.2s ease',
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
