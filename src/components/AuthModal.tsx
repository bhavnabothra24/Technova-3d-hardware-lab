import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Cpu,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  RefreshCw,
  User as UserIcon,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { validateAuthForm, type AuthFormErrors, type AuthFormMode } from '../utils/authErrors';
import { GoogleSignInButton } from './GoogleSignInButton';

interface AuthModalProps {
  open: boolean;
  initialMode?: AuthFormMode;
  onClose: () => void;
  onAuthenticated?: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  open,
  initialMode = 'login',
  onClose,
  onAuthenticated,
}) => {
  const {
    user,
    signingIn,
    signInWithGoogle,
    signInWithEmail,
    registerWithEmail,
    resetPassword,
    resendVerificationEmail,
    refreshAuthUser,
    signOutUser,
  } = useAuth();

  const [mode, setMode] = useState<AuthFormMode>(initialMode);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [fieldErrors, setFieldErrors] = useState<AuthFormErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
  const [verificationStep, setVerificationStep] = useState(false);
  const [checkingVerify, setCheckingVerify] = useState(false);

  useEffect(() => {
    if (open) {
      setMode(initialMode);
      setFieldErrors({});
      setFormError(null);
      setInfoMessage(null);
      setPassword('');
      setConfirmPassword('');
      setShowPassword(false);
      setVerificationStep(Boolean(user && !user.emailVerified));
    }
  }, [open, initialMode, user]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !signingIn && !checkingVerify) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, signingIn, checkingVerify, onClose]);

  if (!open) return null;

  const switchMode = (nextMode: AuthFormMode) => {
    setMode(nextMode);
    setFieldErrors({});
    setFormError(null);
    setInfoMessage(null);
    setPassword('');
    setConfirmPassword('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setInfoMessage(null);

    const validation = validateAuthForm(mode, { fullName, email, password, confirmPassword });
    if (!validation.valid) {
      setFieldErrors(validation.errors);
      return;
    }
    setFieldErrors({});

    if (mode === 'reset') {
      const res = await resetPassword(validation.email);
      if (res.ok) {
        setInfoMessage(`Password reset link sent to ${validation.email}. Check your inbox.`);
      } else if (res.error) {
        setFormError(res.error);
      }
      return;
    }

    if (mode === 'login') {
      const res = await signInWithEmail(validation.email, password);
      if (res.error) {
        setFormError(res.error);
        return;
      }
      if (res.needsVerification) {
        setVerificationStep(true);
        setInfoMessage('Please verify your email address before syncing your cloud workspace.');
        return;
      }
      if (res.user) {
        onAuthenticated?.();
        onClose();
      }
      return;
    }

    // register
    const res = await registerWithEmail(validation.fullName, validation.email, password);
    if (res.error) {
      setFormError(res.error);
      return;
    }
    if (res.needsVerification) {
      setVerificationStep(true);
      setInfoMessage(`Account created! We sent a verification link to ${validation.email}.`);
      return;
    }
    if (res.user) {
      onAuthenticated?.();
      onClose();
    }
  };

  const handleGoogleClick = async () => {
    setFormError(null);
    setInfoMessage(null);
    const res = await signInWithGoogle();
    if (res.error) {
      setFormError(res.error);
      return;
    }
    if (res.user) {
      onAuthenticated?.();
      onClose();
    }
  };

  const handleCheckVerified = async () => {
    setFormError(null);
    setInfoMessage(null);
    setCheckingVerify(true);
    try {
      const verified = await refreshAuthUser();
      if (verified) {
        onAuthenticated?.();
        onClose();
      } else {
        setFormError('Email is not verified yet. Click the link in your inbox, then try again.');
      }
    } finally {
      setCheckingVerify(false);
    }
  };

  const handleResend = async () => {
    setFormError(null);
    setInfoMessage(null);
    const res = await resendVerificationEmail();
    if (res.ok) {
      setInfoMessage('Verification email sent again. Please check your inbox and spam folder.');
    } else if (res.error) {
      setFormError(res.error);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      onClick={() => {
        if (!signingIn && !checkingVerify) onClose();
      }}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-slate-700/90 bg-[#0E1525] p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600 text-white">
              <Cpu className="h-4.5 w-4.5" />
            </div>
            <div>
              <h2 id="auth-modal-title" className="text-base font-semibold text-white">
                {verificationStep
                  ? 'Verify Your Email'
                  : mode === 'register'
                    ? 'Create TECHNOVA Account'
                    : mode === 'reset'
                      ? 'Reset Password'
                      : 'Sign in to TECHNOVA'}
              </h2>
              <p className="text-xs text-slate-400">
                {verificationStep
                  ? 'One quick step to activate Cloud Firestore sync.'
                  : mode === 'register'
                    ? 'Save quizzes, assembly builds, and AI tutor notes permanently.'
                    : mode === 'reset'
                      ? 'We will email you a secure password reset link.'
                      : 'Sync your hardware lab progress across devices.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={signingIn || checkingVerify}
            aria-label="Close sign in dialog"
            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-800 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Verification Step */}
        {verificationStep ? (
          <div className="mt-5 space-y-4">
            <div className="rounded-xl border border-cyan-500/35 bg-cyan-500/10 p-4 text-xs leading-relaxed text-cyan-100">
              <p className="font-semibold text-cyan-300">Check your inbox</p>
              <p className="mt-1">
                We sent a verification link to{' '}
                <span className="font-semibold text-white">{user?.email || email}</span>.
                Click that link, then confirm below to unlock your cloud workspace.
              </p>
            </div>

            {infoMessage && (
              <div className="flex items-start gap-2 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-200">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                <span>{infoMessage}</span>
              </div>
            )}

            {formError && (
              <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-200" role="alert">
                {formError}
              </div>
            )}

            <button
              type="button"
              disabled={checkingVerify}
              onClick={() => void handleCheckVerified()}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-500 disabled:opacity-60"
            >
              <RefreshCw className={`h-4 w-4 ${checkingVerify ? 'animate-spin' : ''}`} />
              {checkingVerify ? 'Checking…' : "I've verified — Continue"}
            </button>

            <div className="flex items-center justify-between gap-2 text-xs">
              <button
                type="button"
                onClick={() => void handleResend()}
                className="font-medium text-blue-400 hover:text-blue-300"
              >
                Resend verification email
              </button>
              <button
                type="button"
                onClick={() => {
                  void signOutUser();
                  setVerificationStep(false);
                }}
                className="font-medium text-slate-400 hover:text-white"
              >
                Use another account
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Mode Switcher Tabs (Sign In / Register) */}
            {mode !== 'reset' && (
              <div
                role="tablist"
                aria-label="Authentication mode"
                className="mt-5 grid grid-cols-2 gap-1 rounded-xl border border-slate-800 bg-[#090E1A] p-1"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'login'}
                  onClick={() => switchMode('login')}
                  className={`rounded-lg py-2 text-xs font-semibold transition-colors ${
                    mode === 'login'
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'register'}
                  onClick={() => switchMode('register')}
                  className={`rounded-lg py-2 text-xs font-semibold transition-colors ${
                    mode === 'register'
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Register
                </button>
              </div>
            )}

            {/* Traditional Form */}
            <form onSubmit={handleSubmit} noValidate className="mt-4 space-y-3.5">
              {mode === 'register' && (
                <div>
                  <label htmlFor="auth-fullname" className="block text-xs font-semibold text-slate-300">
                    Full Name
                  </label>
                  <div className="relative mt-1">
                    <UserIcon className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-500" />
                    <input
                      id="auth-fullname"
                      type="text"
                      value={fullName}
                      onChange={(e) => {
                        setFullName(e.target.value);
                        if (fieldErrors.fullName) setFieldErrors((p) => ({ ...p, fullName: undefined }));
                      }}
                      placeholder="Enter your full name"
                      maxLength={80}
                      autoComplete="name"
                      className="w-full rounded-xl border border-slate-700 bg-[#090E1A] py-2.5 pr-3.5 pl-9 text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
                    />
                  </div>
                  {fieldErrors.fullName && (
                    <p className="mt-1 text-xs text-rose-400" role="alert">
                      {fieldErrors.fullName}
                    </p>
                  )}
                </div>
              )}

              <div>
                <label htmlFor="auth-email" className="block text-xs font-semibold text-slate-300">
                  Email Address
                </label>
                <div className="relative mt-1">
                  <Mail className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-500" />
                  <input
                    id="auth-email"
                    type="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (fieldErrors.email) setFieldErrors((p) => ({ ...p, email: undefined }));
                    }}
                    placeholder="you@example.com"
                    maxLength={120}
                    autoComplete="email"
                    className="w-full rounded-xl border border-slate-700 bg-[#090E1A] py-2.5 pr-3.5 pl-9 text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
                  />
                </div>
                {fieldErrors.email && (
                  <p className="mt-1 text-xs text-rose-400" role="alert">
                    {fieldErrors.email}
                  </p>
                )}
              </div>

              {mode !== 'reset' && (
                <div>
                  <div className="flex items-center justify-between">
                    <label htmlFor="auth-password" className="block text-xs font-semibold text-slate-300">
                      Password
                    </label>
                    {mode === 'login' && (
                      <button
                        type="button"
                        onClick={() => switchMode('reset')}
                        className="text-[11px] font-medium text-blue-400 hover:text-blue-300"
                      >
                        Forgot password?
                      </button>
                    )}
                  </div>
                  <div className="relative mt-1">
                    <Lock className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-500" />
                    <input
                      id="auth-password"
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        if (fieldErrors.password) setFieldErrors((p) => ({ ...p, password: undefined }));
                      }}
                      placeholder={mode === 'register' ? 'Minimum 6 characters' : 'Enter your password'}
                      autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                      className="w-full rounded-xl border border-slate-700 bg-[#090E1A] py-2.5 pr-10 pl-9 text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-white"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  {fieldErrors.password && (
                    <p className="mt-1 text-xs text-rose-400" role="alert">
                      {fieldErrors.password}
                    </p>
                  )}
                </div>
              )}

              {mode === 'register' && (
                <div>
                  <label htmlFor="auth-confirm-password" className="block text-xs font-semibold text-slate-300">
                    Confirm Password
                  </label>
                  <div className="relative mt-1">
                    <KeyRound className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-500" />
                    <input
                      id="auth-confirm-password"
                      type={showPassword ? 'text' : 'password'}
                      value={confirmPassword}
                      onChange={(e) => {
                        setConfirmPassword(e.target.value);
                        if (fieldErrors.confirmPassword) {
                          setFieldErrors((p) => ({ ...p, confirmPassword: undefined }));
                        }
                      }}
                      placeholder="Re-enter your password"
                      autoComplete="new-password"
                      className="w-full rounded-xl border border-slate-700 bg-[#090E1A] py-2.5 pr-3.5 pl-9 text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
                    />
                  </div>
                  {fieldErrors.confirmPassword && (
                    <p className="mt-1 text-xs text-rose-400" role="alert">
                      {fieldErrors.confirmPassword}
                    </p>
                  )}
                </div>
              )}

              {infoMessage && (
                <div className="flex items-start gap-2 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-200">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                  <span>{infoMessage}</span>
                </div>
              )}

              {formError && (
                <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-200" role="alert">
                  {formError}
                </div>
              )}

              <button
                type="submit"
                disabled={signingIn}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-500 disabled:opacity-60"
              >
                {signingIn && (
                  <span
                    aria-hidden="true"
                    className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white"
                  />
                )}
                <span>
                  {mode === 'register'
                    ? signingIn
                      ? 'Creating Account…'
                      : 'Create Account'
                    : mode === 'reset'
                      ? signingIn
                        ? 'Sending Link…'
                        : 'Send Reset Link'
                      : signingIn
                        ? 'Signing In…'
                        : 'Sign In'}
                </span>
              </button>
            </form>

            {mode === 'reset' ? (
              <p className="mt-4 text-center text-xs text-slate-400">
                Remembered your password?{' '}
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className="font-semibold text-blue-400 hover:text-blue-300"
                >
                  Back to Sign In
                </button>
              </p>
            ) : (
              <>
                {/* OR Separator */}
                <div className="my-4 flex items-center gap-3">
                  <span className="h-px flex-1 bg-slate-800" />
                  <span className="text-[11px] font-semibold tracking-wider text-slate-500">OR</span>
                  <span className="h-px flex-1 bg-slate-800" />
                </div>

                {/* Official Google Sign-In Button */}
                <GoogleSignInButton
                  onClick={() => void handleGoogleClick()}
                  loading={signingIn}
                  fullWidth
                />

                <p className="mt-4 text-center text-xs text-slate-400">
                  {mode === 'login' ? (
                    <>
                      New to TECHNOVA?{' '}
                      <button
                        type="button"
                        onClick={() => switchMode('register')}
                        className="font-semibold text-blue-400 hover:text-blue-300"
                      >
                        Create an account
                      </button>
                    </>
                  ) : (
                    <>
                      Already have an account?{' '}
                      <button
                        type="button"
                        onClick={() => switchMode('login')}
                        className="font-semibold text-blue-400 hover:text-blue-300"
                      >
                        Sign in
                      </button>
                    </>
                  )}
                </p>
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
};
