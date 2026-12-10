import type React from 'react';
import { HEADER_CONSTANTS } from './header.constants';

export const ensureMatchFadeInKeyframes = (): void => {
  if (typeof document === 'undefined') return;
  if (document.getElementById(HEADER_CONSTANTS.MATCH_STYLE_ID)) return;

  const styleEl = document.createElement('style');
  styleEl.id = HEADER_CONSTANTS.MATCH_STYLE_ID;
  styleEl.textContent = `
    @keyframes matchFadeIn {
      from {
        opacity: 0;
        transform: translateY(2px);
      }
      to {
        opacity: 1;
        transform: translateY(0);
      }
    }
  `;
  document.head.appendChild(styleEl);
};

export const getHeaderContainerStyle = (show: boolean): React.CSSProperties => ({
  display: 'flex',
  flexDirection: 'column',
  backgroundColor: 'black',
  borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
  width: '100%',
  boxSizing: 'border-box',
  position: 'fixed',
  top: show ? '0' : `${HEADER_CONSTANTS.HIDDEN_TOP_PX}px`,
  transition: HEADER_CONSTANTS.TOP_TRANSITION,
  zIndex: HEADER_CONSTANTS.Z_INDEX,
});

export const getHeaderBarStyle = (isPolicyView: boolean): React.CSSProperties => ({
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  padding: isPolicyView
    ? HEADER_CONSTANTS.POLICY_PADDING
    : HEADER_CONSTANTS.DEFAULT_PADDING,
  minHeight: `${HEADER_CONSTANTS.MIN_HEIGHT_PX}px`,
  boxSizing: 'border-box',
  gap: '12px',
  width: '100%',
});

export const getDropdownOuterStyle = (
  isOpen: boolean,
  measuredMenuHeight: number
): React.CSSProperties => ({
  height: isOpen ? `${measuredMenuHeight}px` : '0px',
  opacity: isOpen ? 1 : 0,
  transform: isOpen ? 'translateY(0)' : 'translateY(-6px)',
  overflow: 'hidden',
  backgroundColor: HEADER_CONSTANTS.DROPDOWN_BG,
  borderTop: isOpen
    ? '1px solid rgba(255, 255, 255, 0.08)'
    : '1px solid rgba(255, 255, 255, 0)',
  pointerEvents: isOpen ? 'auto' : 'none',
  transition: HEADER_CONSTANTS.DROPDOWN_TRANSITION,
});
