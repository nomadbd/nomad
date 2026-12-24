import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { supabase } from '@/supabaseClient';
import { VisibilityIcon } from '@/components/icons/VisibilityIcon';

const POST_AUTH_REDIRECT_KEY = 'nomad_post_auth_redirect';

const resolveSafePostAuthTarget = (): string => {
  try {
    const pending = sessionStorage.getItem(POST_AUTH_REDIRECT_KEY);
    if (!pending) return '/profile';
    const trimmed = pending.trim();
    if (!trimmed.startsWith('/') || trimmed.startsWith('//')) return '/profile';
    if (trimmed === '/admin' || trimmed.startsWith('/admin/')) return '/profile';
    return trimmed;
  } catch {
    return '/profile';
  }
};

export default function AuthForm({ isRecoveryPage = false }) {
  const [view, setView] = useState<'login' | 'signup' | 'forgot' | 'update'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ text: string; isError: boolean } | null>(null);
  const location = useLocation();

  useEffect(() => {
    setShowPassword(false);

    if (isRecoveryPage) {
      setView('update');
      setEmail('');
      setPassword('');
      setMessage(null);
      return;
    }

    const hash = window.location.hash;
    const params = new URLSearchParams(window.location.search);

    if (hash.includes('type=recovery') || params.get('type') === 'recovery') {
      setView('update');
      setEmail('');
      setPassword('');
      setMessage(null);

      setTimeout(() => {
        window.history.replaceState({}, document.title, window.location.pathname);
      }, 500);
    }
  }, [isRecoveryPage]);

  const inputStyle: React.CSSProperties = {
    width: '100%',
    padding: '12px 0',
    backgroundColor: 'transparent',
    border: 'none',
    borderBottom: '1px solid #ffffff',
    color: '#ffffff',
    marginBottom: '20px',
    outline: 'none',
    boxSizing: 'border-box',
  };

  const passwordInputStyle: React.CSSProperties = {
    ...inputStyle,
    paddingRight: '32px',
  };

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage(null);

    let error = null;

    if (view === 'signup') {
      const { error: signUpError } = await supabase.auth.signUp({ email, password });
      error = signUpError;
      if (!error) setMessage({ text: 'CHECK YOUR EMAIL TO CONFIRM!', isError: false });
    } else if (view === 'login') {
      const { data: loginData, error: loginError } = await supabase.auth.signInWithPassword({ email, password });
      error = loginError;
      if (!error && loginData?.user) {
        const { data: profileData } = await supabase
          .from('profiles')
          .select('status')
          .eq('id', loginData.user.id)
          .maybeSingle();

        if (String(profileData?.status || '').toUpperCase() === 'PENDING_DELETION') {
          await supabase.auth.signOut();
          setMessage({
            text: 'YOUR ACCOUNT IS UNDER DELETION REVIEW. ACCESS IS DISABLED.',
            isError: true,
          });
          setLoading(false);
          return;
        }

        const targetPath = resolveSafePostAuthTarget();
        try {
          sessionStorage.removeItem(POST_AUTH_REDIRECT_KEY);
        } catch {}
        window.location.href = targetPath;
      }
    } else if (view === 'forgot') {
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/update-password`,
      });
      error = resetError;
      if (!error) setMessage({ text: 'PASSWORD RESET LINK SENT!', isError: false });
    } else if (view === 'update') {
      const { error: updateError } = await supabase.auth.updateUser({ password: password });
      error = updateError;
      if (!error) {
        const targetPath = resolveSafePostAuthTarget();
        try {
          sessionStorage.removeItem(POST_AUTH_REDIRECT_KEY);
        } catch {}
        setMessage({ text: 'PASSWORD UPDATED SUCCESSFULLY!', isError: false });
        setTimeout(() => {
          window.location.href = targetPath;
        }, 2000);
      }
    }

    if (error) {
      setMessage({ text: error.message.toUpperCase(), isError: true });
    }
    setLoading(false);
  };

  return (
    <div style={{
      width: '100%',
      maxWidth: '320px',
      color: '#ffffff',
      fontFamily: 'sans-serif',
      margin: 'auto',
      paddingTop: isRecoveryPage ? '130px' : '100px',
      paddingLeft: '20px',
      paddingRight: '20px',
      boxSizing: 'border-box'
    }}>

      <h2 style={{
        letterSpacing: '6px',
        marginBottom: '50px',
        fontWeight: '200',
        textAlign: 'center'
      }}>NOMAD</h2>

      <form onSubmit={handleAuth}>
        {view !== 'update' && (
          <input
            type="email"
            placeholder="EMAIL"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            style={inputStyle}
            autoComplete="email"
          />
        )}

        {view !== 'forgot' && (
          <div style={{ position: 'relative', width: '100%' }}>
            <input
              type={showPassword ? 'text' : 'password'}
              placeholder={view === 'update' ? "NEW PASSWORD" : "PASSWORD"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              style={passwordInputStyle}
              autoComplete={view === 'update' ? "new-password" : "current-password"}
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              aria-pressed={showPassword}
              style={{
                position: 'absolute',
                right: '0',
                top: '10px',
                background: 'transparent',
                border: 'none',
                cursor: 'pointer',
                padding: '2px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <VisibilityIcon visible={showPassword} size={18} />
            </button>
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          style={{
            width: '100%',
            padding: '14px',
            backgroundColor: '#fff',
            color: '#000',
            border: 'none',
            cursor: 'pointer',
            fontSize: '10px',
            letterSpacing: '2px',
            marginTop: isRecoveryPage ? '40px' : '10px'
          }}
        >
          {loading ? 'PROCESSING...' :
           view === 'login' ? 'SIGN IN' :
           view === 'signup' ? 'SIGN UP' :
           view === 'update' ? 'UPDATE PASSWORD' : 'SEND RESET LINK'}
        </button>
      </form>

      {message && (
        <div style={{
          textAlign: 'center',
          marginTop: '25px',
          color: message.isError ? '#ff4d4d' : '#4dff4d',
          fontSize: '10px',
          letterSpacing: '1px',
          textTransform: 'uppercase'
        }}>
          {message.text}
        </div>
      )}

      {view !== 'update' && (
        <div style={{ textAlign: 'center', marginTop: '20px', fontSize: '10px', cursor: 'pointer', letterSpacing: '1px' }}>
          {view === 'login' && (
            <>
              <p onClick={() => { setView('signup'); setMessage(null); setShowPassword(false); }}>NEED AN ACCOUNT? SIGN UP</p>
              <p onClick={() => { setView('forgot'); setMessage(null); setShowPassword(false); }} style={{ marginTop: '10px' }}>FORGOT PASSWORD?</p>
            </>
          )}
          {view !== 'login' && <p onClick={() => { setView('login'); setMessage(null); setShowPassword(false); }}>BACK TO LOGIN</p>}
        </div>
      )}
    </div>
  );
}
