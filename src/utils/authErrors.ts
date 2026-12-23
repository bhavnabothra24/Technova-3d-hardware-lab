export function mapFirebaseAuthError(error: unknown): string {
  const rawCode =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code ?? '')
      : '';

  switch (rawCode) {
    case 'auth/popup-closed-by-user':
      return 'Google sign-in was cancelled. Click "Continue with Google" to try again.';
    case 'auth/cancelled-popup-request':
      return 'Sign-in request was cancelled because another attempt started. Please try again.';
    case 'auth/popup-blocked':
      return 'Popup was blocked by your browser. Please allow popups for this site and try again.';
    case 'auth/network-request-failed':
      return 'Network connection failed. Please check your internet connection and try again.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Try signing in instead.';
    case 'auth/weak-password':
      return 'Password is too weak. Use at least 6 characters.';
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
    case 'auth/user-not-found':
      return 'Invalid email or password. Please check your credentials and try again.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/missing-password':
      return 'Please enter your password.';
    case 'auth/missing-email':
      return 'Please enter your email address.';
    case 'auth/invalid-user-token':
    case 'auth/user-token-expired':
      return 'Your session has expired. Please sign in again.';
    case 'auth/unauthorized-domain':
    case 'auth/operation-not-allowed':
    case 'auth/invalid-api-key':
    case 'auth/app-not-authorized':
    case 'auth/configuration-not-found':
      return 'Firebase configuration error: Enable this sign-in method (and authorized domain) in Firebase Console.';
    case 'auth/user-disabled':
      return 'This account has been disabled. Please contact support or try another account.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a moment and try again.';
    case 'permission-denied':
      return 'Unauthorized access. Please make sure your email is verified and you are signed in.';
    default: {
      const msg = error instanceof Error ? error.message.toLowerCase() : '';
      if (msg.includes('network') || msg.includes('offline')) {
        return 'Network connection failed. Please check your internet connection and try again.';
      }
      if (msg.includes('permission')) {
        return 'Unauthorized access. Please verify your email and sign in again.';
      }
      return 'Unable to complete authentication right now. Please try again.';
    }
  }
}

export function isValidPhotoUrl(rawUrl: unknown): string {
  if (typeof rawUrl !== 'string') return '';
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.length > 500) return '';
  if (trimmed.startsWith('https://')) return trimmed;
  return '';
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export type AuthFormMode = 'login' | 'register' | 'reset';

export interface AuthFormErrors {
  fullName?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
}

export function validateAuthForm(
  mode: AuthFormMode,
  values: {
    fullName?: string;
    email?: string;
    password?: string;
    confirmPassword?: string;
  },
): { valid: boolean; errors: AuthFormErrors; email: string; fullName: string } {
  const email = (values.email ?? '').trim();
  const fullName = (values.fullName ?? '').trim();
  const password = values.password ?? '';
  const confirmPassword = values.confirmPassword ?? '';
  const errors: AuthFormErrors = {};

  if (mode === 'register') {
    if (!fullName) {
      errors.fullName = 'Please enter your full name.';
    } else if (fullName.length < 2) {
      errors.fullName = 'Full name must be at least 2 characters.';
    } else if (fullName.length > 80) {
      errors.fullName = 'Full name must be 80 characters or fewer.';
    }
  }

  if (!email) {
    errors.email = 'Please enter your email address.';
  } else if (email.length > 120 || !EMAIL_PATTERN.test(email)) {
    errors.email = 'Please enter a valid email address.';
  }

  if (mode === 'login' || mode === 'register') {
    if (!password) {
      errors.password = 'Please enter your password.';
    } else if (mode === 'register' && password.length < 6) {
      errors.password = 'Password must be at least 6 characters.';
    }
  }

  if (mode === 'register') {
    if (!confirmPassword) {
      errors.confirmPassword = 'Please confirm your password.';
    } else if (confirmPassword !== password) {
      errors.confirmPassword = 'Passwords do not match.';
    }
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    email,
    fullName,
  };
}

export function getAuthProviderType(providerIds: string[]): 'google' | 'password' {
  return providerIds.includes('google.com') ? 'google' : 'password';
}
