import React from 'react';

interface GoogleSignInButtonProps {
  onClick: () => void;
  loading?: boolean;
  disabled?: boolean;
  label?: string;
  compactOnMobile?: boolean;
  fullWidth?: boolean;
  className?: string;
}

export const GoogleSignInButton: React.FC<GoogleSignInButtonProps> = ({
  onClick,
  loading = false,
  disabled = false,
  label = 'Continue with Google',
  compactOnMobile = false,
  fullWidth = true,
  className = '',
}) => {
  const isDisabled = disabled || loading;

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={isDisabled}
      aria-busy={loading}
      aria-label={loading ? 'Signing in with Google' : label}
      className={`inline-flex ${fullWidth ? 'w-full' : 'w-auto'} items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-[#1F1F1F] shadow-sm transition-colors hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-blue-500/60 focus:ring-offset-2 focus:ring-offset-[#0A0F1D] disabled:cursor-not-allowed disabled:opacity-65 whitespace-nowrap ${className}`}
    >
      {loading ? (
        <span
          aria-hidden="true"
          className="h-4 w-4 shrink-0 animate-spin rounded-full border-2 border-slate-300 border-t-blue-600"
        />
      ) : (
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="h-4 w-4 shrink-0"
        >
          <path
            fill="#4285F4"
            d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
          />
          <path
            fill="#34A853"
            d="M12 24c3.3 0 6.08-1.09 8.1-2.96l-3.88-3.05c-1.1.74-2.51 1.18-4.22 1.18-3.25 0-6.01-2.2-6.99-5.15H1.01v3.14C3.05 21.2 7.24 24 12 24z"
          />
          <path
            fill="#FBBC05"
            d="M5.01 14.02c-.25-.74-.39-1.54-.39-2.37s.14-1.63.39-2.37V6.14H1.01C.37 7.42 0 8.86 0 11.65s.37 4.23 1.01 5.51l4-3.14z"
          />
          <path
            fill="#EA4335"
            d="M12 4.75c1.79 0 3.41.62 4.68 1.83l3.51-3.51C18.08 1.09 15.3 0 12 0 7.24 0 3.05 2.8 1.01 6.86l4 3.14c.98-2.95 3.74-5.25 6.99-5.25z"
          />
        </svg>
      )}
      {compactOnMobile ? (
        <>
          <span className="hidden sm:inline">{loading ? 'Signing in…' : label}</span>
          <span className="sm:hidden">{loading ? '…' : 'Sign in'}</span>
        </>
      ) : (
        <span>{loading ? 'Signing in…' : label}</span>
      )}
    </button>
  );
};
