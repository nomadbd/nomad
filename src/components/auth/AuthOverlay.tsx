import React, { useState, useEffect } from 'react';
import AuthForm from './AuthForm';
import { AuthErrorBoundary } from './AuthErrorBoundary';

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

const AuthOverlay: React.FC<Props> = ({ isOpen, onClose }) => {
  const [shouldRender, setShouldRender] = useState(isOpen);
  const [isVisible, setIsVisible] = useState(false);
  const [boundaryKey, setBoundaryKey] = useState(0);

  useEffect(() => {
    let rafId: number;
    let timerId: ReturnType<typeof setTimeout>;

    if (isOpen) {
      setShouldRender(true);
      rafId = requestAnimationFrame(() => {
        rafId = requestAnimationFrame(() => {
          setIsVisible(true);
        });
      });
    } else {
      setIsVisible(false);
      timerId = setTimeout(() => {
        setShouldRender(false);
        setBoundaryKey((prev) => prev + 1);
      }, 260);
    }

    return () => {
      cancelAnimationFrame(rafId);
      clearTimeout(timerId);
    };
  }, [isOpen]);

  if (!shouldRender) return null;

  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        width: '100vw',
        height: '100vh',
        backgroundColor: '#1a1a1a',
        zIndex: 9999,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        padding: '20px',
        overflowY: 'auto',
        opacity: isVisible ? 1 : 0,
        pointerEvents: isVisible ? 'auto' : 'none',
        transition: 'opacity 0.26s cubic-bezier(0.22, 1, 0.36, 1)',
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '320px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          transform: isVisible ? 'translate3d(0, 0, 0)' : 'translate3d(0, 12px, 0)',
          transition: 'transform 0.28s cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      >
        <AuthErrorBoundary key={boundaryKey}>
          <AuthForm />
        </AuthErrorBoundary>

        <button
          type="button"
          onClick={onClose}
          style={{
            marginTop: '20px',
            background: 'none',
            border: 'none',
            fontSize: '11px',
            cursor: 'pointer',
            color: '#555',
            letterSpacing: '2px',
            textTransform: 'uppercase',
          }}
        >
          Cancel
        </button>
      </div>
    </div>
  );
};

export default AuthOverlay;
