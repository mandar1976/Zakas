import { useEffect, useState } from 'react';
import { X, ShieldCheck } from 'lucide-react';
import { signInWithPopup } from 'firebase/auth';
import { auth, googleAuthProvider, isFirebaseConfigured } from '../lib/firebase';
import type { UserProfile } from '../types';

interface AuthModalProps {
  open: boolean;
  initialMode?: 'login' | 'register' | 'admin';
  onClose: () => void;
  onAuthenticated: (user: UserProfile, token: string) => void;
}

export function AuthModal({
  open,
  initialMode = 'login',
  onClose,
  onAuthenticated,
}: AuthModalProps) {
  const [mode, setMode] = useState<'login' | 'register' | 'admin'>(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [adminClaimRequired, setAdminClaimRequired] = useState(false);
  const [hasEnvAdminPasscode, setHasEnvAdminPasscode] = useState(false);

  useEffect(() => {
    setMode(initialMode);
    setError('');
  }, [initialMode, open]);

  useEffect(() => {
    if (!open) return;
    fetch('/api/auth/status')
      .then((r) => r.json())
      .then((d) => {
        setAdminClaimRequired(Boolean(d.adminClaimRequired));
        setHasEnvAdminPasscode(Boolean(d.hasEnvAdminPasscode));
      })
      .catch(() => {});
  }, [open]);

  if (!open) return null;

  const handleGoogleSignIn = async () => {
    if (!auth || !googleAuthProvider) return;
    setLoading(true);
    setError('');
    try {
      const cred = await signInWithPopup(auth, googleAuthProvider);
      const idToken = await cred.user.getIdToken();
      const res = await fetch('/api/auth/me', {
        headers: { Authorization: `Bearer ${idToken}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Google sign-in failed.');
      onAuthenticated(data.user, idToken);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google sign-in failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      let endpoint = '/api/auth/login';
      let payload: Record<string, string> = { email, password };

      if (mode === 'register') {
        endpoint = '/api/auth/register';
        payload = { name, email, phone, password };
      } else if (mode === 'admin') {
        endpoint = adminClaimRequired ? '/api/auth/admin/claim' : '/api/auth/admin/login';
        payload = adminClaimRequired
          ? { email: email || 'services.mum@gmail.com', password }
          : { password };
      }

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Authentication failed.');
        return;
      }
      onAuthenticated(data.user, data.token);
      setPassword('');
      onClose();
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="w-full max-w-md bg-[#FDFBF7] border border-[#E4DBD0] rounded-lg p-6 shadow-xl relative">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close dialog"
          className="absolute top-4 right-4 h-9 w-9 flex items-center justify-center rounded-md text-[#5C4B3E] hover:bg-[#EFE8DC]"
        >
          <X className="w-4 h-4" />
        </button>

        <h2 id="auth-modal-title" className="font-display text-2xl font-semibold text-[#1F1712] pr-8">
          {mode === 'login'
            ? 'Welcome back'
            : mode === 'register'
            ? 'Create your account'
            : adminClaimRequired
            ? 'Set up admin access'
            : 'Administrator sign in'}
        </h2>
        <p className="text-sm text-[#5C4B3E] mt-1">
          {mode === 'admin'
            ? adminClaimRequired
              ? 'First-run setup: choose a strong password to claim store administrator access.'
              : hasEnvAdminPasscode
              ? 'Enter the server-configured admin passcode to open the dashboard.'
              : 'Sign in with your claimed store administrator password.'
            : 'Track orders, save shipping addresses, and download GST invoices.'}
        </p>

        {/* Mode switch */}
        <div className="grid grid-cols-3 gap-1 p-1 bg-[#EFE8DC] rounded-md mt-5 text-xs font-medium">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError('');
            }}
            className={`py-2 rounded transition-colors ${
              mode === 'login' ? 'bg-white text-[#1F1712] shadow-sm' : 'text-[#5C4B3E]'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError('');
            }}
            className={`py-2 rounded transition-colors ${
              mode === 'register' ? 'bg-white text-[#1F1712] shadow-sm' : 'text-[#5C4B3E]'
            }`}
          >
            Register
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('admin');
              setError('');
            }}
            className={`py-2 rounded transition-colors ${
              mode === 'admin' ? 'bg-white text-[#1F1712] shadow-sm' : 'text-[#5C4B3E]'
            }`}
          >
            Admin
          </button>
        </div>

        {isFirebaseConfigured && mode !== 'admin' && (
          <div className="mt-4">
            <button
              type="button"
              disabled={loading}
              onClick={handleGoogleSignIn}
              className="w-full py-2.5 px-4 border border-[#D8CEC1] bg-white hover:bg-[#F5EFE6] text-[#1F1712] text-sm font-medium rounded-md transition-colors"
            >
              Continue with Google
            </button>
            <div className="flex items-center gap-3 my-4 text-xs text-[#8A796B]">
              <span className="h-px flex-1 bg-[#E4DBD0]" />
              <span>or use email</span>
              <span className="h-px flex-1 bg-[#E4DBD0]" />
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
          {mode === 'register' && (
            <>
              <div>
                <label className="block text-xs font-medium text-[#1F1712] mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Sneha Deshmukh"
                  className="w-full px-3 py-2 text-sm bg-white border border-[#D8CEC1] rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#1F1712] mb-1">Mobile Number (optional)</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="9822011223"
                  className="w-full px-3 py-2 text-sm bg-white border border-[#D8CEC1] rounded-md"
                />
              </div>
            </>
          )}

          {(mode !== 'admin' || adminClaimRequired) && (
            <div>
              <label className="block text-xs font-medium text-[#1F1712] mb-1">Email Address</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={mode === 'admin' ? 'services.mum@gmail.com' : 'you@example.in'}
                className="w-full px-3 py-2 text-sm bg-white border border-[#D8CEC1] rounded-md"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-[#1F1712] mb-1">
              {mode === 'admin'
                ? adminClaimRequired
                  ? 'Create Admin Password (min 8 chars)'
                  : 'Admin Password'
                : 'Password'}
            </label>
            <input
              type="password"
              required
              minLength={mode === 'login' ? 1 : 8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-3 py-2 text-sm bg-white border border-[#D8CEC1] rounded-md"
            />
          </div>

          {error && (
            <p className="text-xs text-[#9B1C1C] bg-[#9B1C1C]/8 border border-[#9B1C1C]/20 rounded-md px-3 py-2">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 px-4 bg-[#9B1C1C] hover:bg-[#7A1414] disabled:opacity-60 text-white text-sm font-semibold rounded-md transition-colors"
          >
            {loading
              ? 'Please wait…'
              : mode === 'login'
              ? 'Sign In'
              : mode === 'register'
              ? 'Create Account'
              : adminClaimRequired
              ? 'Claim Admin Account'
              : 'Open Admin Dashboard'}
          </button>

          <p className="flex items-center gap-1.5 text-[11px] text-[#5C4B3E] pt-1">
            <ShieldCheck className="w-3.5 h-3.5 text-[#1E5A3B] shrink-0" />
            Passwords are salted and hashed on the server. Session tokens stay in memory only.
          </p>
        </form>
      </div>
    </div>
  );
}
