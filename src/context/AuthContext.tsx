import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  reload,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { auth, googleProvider } from '../firebase';
import { mapFirebaseAuthError } from '../utils/authErrors';
import { ensureUserProfile } from '../services/firestoreDb';

interface AuthActionResult {
  user: User | null;
  error: string | null;
  needsVerification?: boolean;
}

interface AuthContextValue {
  user: User | null;
  authReady: boolean;
  signingIn: boolean;
  authError: string | null;
  signInWithGoogle: () => Promise<AuthActionResult>;
  signInWithEmail: (email: string, password: string) => Promise<AuthActionResult>;
  registerWithEmail: (
    fullName: string,
    email: string,
    password: string,
  ) => Promise<AuthActionResult>;
  resetPassword: (email: string) => Promise<{ ok: boolean; error: string | null }>;
  resendVerificationEmail: () => Promise<{ ok: boolean; error: string | null }>;
  refreshAuthUser: () => Promise<boolean>;
  signOutUser: () => Promise<void>;
  clearAuthError: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const inFlightRef = useRef(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(
      auth,
      (firebaseUser) => {
        setUser(firebaseUser);
        setAuthReady(true);
      },
      (err) => {
        console.error('Auth state observer error:', err);
        setAuthError(mapFirebaseAuthError(err));
        setAuthReady(true);
      },
    );
    return unsubscribe;
  }, []);

  const signInWithGoogle = useCallback(async (): Promise<AuthActionResult> => {
    if (inFlightRef.current) return { user: null, error: null };
    inFlightRef.current = true;
    setAuthError(null);
    setSigningIn(true);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      await ensureUserProfile(cred.user, { recordLogin: true });
      return { user: cred.user, error: null };
    } catch (err) {
      const msg = mapFirebaseAuthError(err);
      setAuthError(msg);
      return { user: null, error: msg };
    } finally {
      inFlightRef.current = false;
      setSigningIn(false);
    }
  }, []);

  const signInWithEmail = useCallback(
    async (email: string, password: string): Promise<AuthActionResult> => {
      if (inFlightRef.current) return { user: null, error: null };
      inFlightRef.current = true;
      setAuthError(null);
      setSigningIn(true);
      try {
        const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
        if (cred.user.emailVerified) {
          await ensureUserProfile(cred.user, { recordLogin: true });
          return { user: cred.user, error: null, needsVerification: false };
        }
        return { user: cred.user, error: null, needsVerification: true };
      } catch (err) {
        const msg = mapFirebaseAuthError(err);
        setAuthError(msg);
        return { user: null, error: msg };
      } finally {
        inFlightRef.current = false;
        setSigningIn(false);
      }
    },
    [],
  );

  const registerWithEmail = useCallback(
    async (fullName: string, email: string, password: string): Promise<AuthActionResult> => {
      if (inFlightRef.current) return { user: null, error: null };
      inFlightRef.current = true;
      setAuthError(null);
      setSigningIn(true);
      try {
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        await updateProfile(cred.user, { displayName: fullName.trim().slice(0, 80) });
        try {
          await sendEmailVerification(cred.user);
        } catch (verifyErr) {
          console.warn('Could not send verification email automatically:', verifyErr);
        }
        setUser(auth.currentUser ?? cred.user);
        return { user: cred.user, error: null, needsVerification: !cred.user.emailVerified };
      } catch (err) {
        const msg = mapFirebaseAuthError(err);
        setAuthError(msg);
        return { user: null, error: msg };
      } finally {
        inFlightRef.current = false;
        setSigningIn(false);
      }
    },
    [],
  );

  const resetPassword = useCallback(
    async (email: string): Promise<{ ok: boolean; error: string | null }> => {
      if (inFlightRef.current) return { ok: false, error: null };
      inFlightRef.current = true;
      setAuthError(null);
      setSigningIn(true);
      try {
        await sendPasswordResetEmail(auth, email.trim());
        return { ok: true, error: null };
      } catch (err) {
        const msg = mapFirebaseAuthError(err);
        return { ok: false, error: msg };
      } finally {
        inFlightRef.current = false;
        setSigningIn(false);
      }
    },
    [],
  );

  const resendVerificationEmail = useCallback(async () => {
    const current = auth.currentUser;
    if (!current) return { ok: false, error: 'Please sign in first.' };
    try {
      await sendEmailVerification(current);
      return { ok: true, error: null };
    } catch (err) {
      return { ok: false, error: mapFirebaseAuthError(err) };
    }
  }, []);

  const refreshAuthUser = useCallback(async (): Promise<boolean> => {
    const current = auth.currentUser;
    if (!current) return false;
    try {
      await reload(current);
      await current.getIdToken(true);
      setUser(auth.currentUser);
      if (current.emailVerified) {
        await ensureUserProfile(current, { recordLogin: true });
        return true;
      }
      return false;
    } catch (err) {
      setAuthError(mapFirebaseAuthError(err));
      return false;
    }
  }, []);

  const signOutUser = useCallback(async () => {
    setAuthError(null);
    try {
      await signOut(auth);
    } catch (err) {
      setAuthError(mapFirebaseAuthError(err));
    }
  }, []);

  const clearAuthError = useCallback(() => setAuthError(null), []);

  return (
    <AuthContext.Provider
      value={{
        user,
        authReady,
        signingIn,
        authError,
        signInWithGoogle,
        signInWithEmail,
        registerWithEmail,
        resetPassword,
        resendVerificationEmail,
        refreshAuthUser,
        signOutUser,
        clearAuthError,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return ctx;
}
