import { type FormEvent, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
  User,
  UserPlus,
} from 'lucide-react';
import { motion } from 'motion/react';
import type { AdminUser } from '../../types/portfolio.ts';

interface AdminAuthViewProps {
  hasAdmin: boolean;
  onRegistered: () => void;
  onLoginSuccess: (token: string, admin: AdminUser) => void;
  onBackToPortfolio: () => void;
}

export function AdminAuthView({
  hasAdmin,
  onRegistered,
  onLoginSuccess,
  onBackToPortfolio,
}: AdminAuthViewProps) {
  // Registration state (only usable when !hasAdmin)
  const [fullName, setFullName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Login state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const passwordChecks = {
    length: regPassword.length >= 8,
    upper: /[A-Z]/.test(regPassword),
    lower: /[a-z]/.test(regPassword),
    digit: /[0-9]/.test(regPassword),
  };

  const handleRegister = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    if (fullName.trim().length < 2) {
      setError('Please enter your full name (at least 2 characters).');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(regEmail.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!passwordChecks.length || !passwordChecks.upper || !passwordChecks.lower || !passwordChecks.digit) {
      setError('Password must be 8+ characters and include uppercase, lowercase, and a number.');
      return;
    }
    if (regPassword !== confirmPassword) {
      setError('Password and Confirm Password do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/admin/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'XMLHttpRequest',
        },
        body: JSON.stringify({
          fullName: fullName.trim(),
          email: regEmail.trim(),
          password: regPassword,
          confirmPassword,
        }),
      });
      const rawText = await res.text();
      let data: { ok?: boolean; message?: string; error?: string } = {};
      if (rawText) {
        try {
          data = JSON.parse(rawText) as { ok?: boolean; message?: string; error?: string };
        } catch {
          setError(`Server returned an unexpected response (${res.status}). Ensure API routes are running.`);
          return;
        }
      }
      if (!res.ok || !data.ok) {
        setError(data.error || `Could not complete admin registration (HTTP ${res.status}).`);
        return;
      }

      setLoginEmail(regEmail.trim());
      setRegPassword('');
      setConfirmPassword('');
      setSuccessMsg(data.message || 'Admin account created successfully. Please sign in below.');
      onRegistered();
    } catch {
      setError('Could not reach the server. Please check your connection and try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogin = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(loginEmail.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!loginPassword) {
      setError('Please enter your password.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'XMLHttpRequest',
        },
        body: JSON.stringify({
          email: loginEmail.trim(),
          password: loginPassword,
        }),
      });
      const rawText = await res.text();
      let data: {
        ok?: boolean;
        token?: string;
        admin?: AdminUser;
        error?: string;
      } = {};
      if (rawText) {
        try {
          data = JSON.parse(rawText) as {
            ok?: boolean;
            token?: string;
            admin?: AdminUser;
            error?: string;
          };
        } catch {
          setError(`Server returned an unexpected response (${res.status}). Ensure API routes are running.`);
          return;
        }
      }
      if (!res.ok || !data.ok || !data.token || !data.admin) {
        setError(data.error || `Invalid email or password (HTTP ${res.status}).`);
        return;
      }

      setLoginPassword('');
      onLoginSuccess(data.token, data.admin);
    } catch {
      setError('Could not reach the server. Please check your connection and try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#EEF3FA] text-[#1E293B] flex flex-col justify-between py-8 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-6xl">
        <button
          type="button"
          onClick={onBackToPortfolio}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white text-[#1E293B] text-sm font-semibold border border-slate-200/80 shadow-xs hover:border-[#25C77A] hover:text-[#189D5E] transition-all duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#25C77A]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Portfolio</span>
        </button>
      </div>

      <main className="mx-auto w-full max-w-md my-10">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
          className="bg-white rounded-2xl p-6 sm:p-9 shadow-sm border border-slate-200/80"
        >
          <div className="flex flex-col items-center text-center mb-7">
            <div className="w-14 h-14 rounded-2xl bg-[#1E293B] text-[#25C77A] flex items-center justify-center shadow-sm mb-4">
              {hasAdmin ? <ShieldCheck className="w-7 h-7" /> : <UserPlus className="w-7 h-7" />}
            </div>
            <h1 className="font-display text-2xl font-bold text-[#1E293B] tracking-tight">
              {hasAdmin ? 'Admin Sign In' : 'Initial Admin Setup'}
            </h1>
            <p className="mt-2 text-sm text-[#64748B] leading-relaxed">
              {hasAdmin
                ? 'Sign in with your administrator credentials to manage portfolio content and contact messages.'
                : 'Create the primary administrator account. Public registration will be permanently locked once completed.'}
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="mb-5 flex items-start gap-3 p-4 rounded-xl bg-[#E74C5A]/10 border border-[#E74C5A]/30 text-[#B42331] text-sm"
            >
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {successMsg && (
            <div
              role="status"
              className="mb-5 flex items-start gap-3 p-4 rounded-xl bg-[#25C77A]/12 border border-[#25C77A]/35 text-[#147D4B] text-sm"
            >
              <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
              <span>{successMsg}</span>
            </div>
          )}

          {!hasAdmin ? (
            <form onSubmit={handleRegister} noValidate className="space-y-4">
              <div>
                <label htmlFor="reg-fullname" className="block text-sm font-semibold text-[#1E293B] mb-1.5">
                  Full Name
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="reg-fullname"
                    type="text"
                    required
                    autoComplete="name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Ali Murtaza"
                    className="w-full pl-10 pr-4 py-3 rounded-xl bg-[#EEF3FA]/70 border border-slate-200 text-[#1E293B] placeholder:text-[#64748B]/70 focus:outline-none focus:bg-white focus:border-[#25C77A] focus:ring-2 focus:ring-[#25C77A]/20 transition-all"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="reg-email" className="block text-sm font-semibold text-[#1E293B] mb-1.5">
                  Admin Email
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="reg-email"
                    type="email"
                    required
                    autoComplete="email"
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    placeholder="admin@example.com"
                    className="w-full pl-10 pr-4 py-3 rounded-xl bg-[#EEF3FA]/70 border border-slate-200 text-[#1E293B] placeholder:text-[#64748B]/70 focus:outline-none focus:bg-white focus:border-[#25C77A] focus:ring-2 focus:ring-[#25C77A]/20 transition-all"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="reg-password" className="block text-sm font-semibold text-[#1E293B] mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="reg-password"
                    type={showRegPassword ? 'text' : 'password'}
                    required
                    autoComplete="new-password"
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    placeholder="Minimum 8 characters"
                    className="w-full pl-10 pr-11 py-3 rounded-xl bg-[#EEF3FA]/70 border border-slate-200 text-[#1E293B] placeholder:text-[#64748B]/70 focus:outline-none focus:bg-white focus:border-[#25C77A] focus:ring-2 focus:ring-[#25C77A]/20 transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowRegPassword((prev) => !prev)}
                    aria-label={showRegPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[#64748B] hover:text-[#1E293B] cursor-pointer"
                  >
                    {showRegPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                <div className="mt-2 grid grid-cols-2 gap-1.5 text-xs text-[#64748B]">
                  <span className={passwordChecks.length ? 'text-[#189D5E] font-medium' : ''}>
                    {passwordChecks.length ? '✓' : '·'} 8+ characters
                  </span>
                  <span className={passwordChecks.upper ? 'text-[#189D5E] font-medium' : ''}>
                    {passwordChecks.upper ? '✓' : '·'} Uppercase letter
                  </span>
                  <span className={passwordChecks.lower ? 'text-[#189D5E] font-medium' : ''}>
                    {passwordChecks.lower ? '✓' : '·'} Lowercase letter
                  </span>
                  <span className={passwordChecks.digit ? 'text-[#189D5E] font-medium' : ''}>
                    {passwordChecks.digit ? '✓' : '·'} Number
                  </span>
                </div>
              </div>

              <div>
                <label htmlFor="reg-confirm" className="block text-sm font-semibold text-[#1E293B] mb-1.5">
                  Confirm Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="reg-confirm"
                    type={showConfirmPassword ? 'text' : 'password'}
                    required
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter password"
                    className="w-full pl-10 pr-11 py-3 rounded-xl bg-[#EEF3FA]/70 border border-slate-200 text-[#1E293B] placeholder:text-[#64748B]/70 focus:outline-none focus:bg-white focus:border-[#25C77A] focus:ring-2 focus:ring-[#25C77A]/20 transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((prev) => !prev)}
                    aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[#64748B] hover:text-[#1E293B] cursor-pointer"
                  >
                    {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full mt-2 inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-[#25C77A] text-white font-semibold text-base shadow-[0_8px_20px_rgba(37,199,122,0.26)] hover:bg-[#2EDB88] disabled:opacity-65 disabled:cursor-not-allowed transition-all duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#25C77A] focus-visible:ring-offset-2"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Creating Admin Account...</span>
                  </>
                ) : (
                  <>
                    <UserPlus className="w-4 h-4" />
                    <span>Complete Admin Registration</span>
                  </>
                )}
              </button>
            </form>
          ) : (
            <form onSubmit={handleLogin} noValidate className="space-y-4">
              <div>
                <label htmlFor="login-email" className="block text-sm font-semibold text-[#1E293B] mb-1.5">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="login-email"
                    type="email"
                    required
                    autoComplete="email"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="admin@example.com"
                    className="w-full pl-10 pr-4 py-3 rounded-xl bg-[#EEF3FA]/70 border border-slate-200 text-[#1E293B] placeholder:text-[#64748B]/70 focus:outline-none focus:bg-white focus:border-[#25C77A] focus:ring-2 focus:ring-[#25C77A]/20 transition-all"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="login-password" className="block text-sm font-semibold text-[#1E293B] mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="login-password"
                    type={showLoginPassword ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full pl-10 pr-11 py-3 rounded-xl bg-[#EEF3FA]/70 border border-slate-200 text-[#1E293B] placeholder:text-[#64748B]/70 focus:outline-none focus:bg-white focus:border-[#25C77A] focus:ring-2 focus:ring-[#25C77A]/20 transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowLoginPassword((prev) => !prev)}
                    aria-label={showLoginPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[#64748B] hover:text-[#1E293B] cursor-pointer"
                  >
                    {showLoginPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full mt-2 inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-[#25C77A] text-white font-semibold text-base shadow-[0_8px_20px_rgba(37,199,122,0.26)] hover:bg-[#2EDB88] disabled:opacity-65 disabled:cursor-not-allowed transition-all duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#25C77A] focus-visible:ring-offset-2"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Signing In...</span>
                  </>
                ) : (
                  <>
                    <ShieldCheck className="w-4 h-4" />
                    <span>Sign In to Dashboard</span>
                  </>
                )}
              </button>
            </form>
          )}
        </motion.div>
      </main>

      <footer className="text-center text-xs text-[#64748B]">
        Protected Portfolio Administration · Server-verified sessions
      </footer>
    </div>
  );
}
