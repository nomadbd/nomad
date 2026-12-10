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
