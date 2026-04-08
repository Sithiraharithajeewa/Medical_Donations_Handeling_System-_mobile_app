import { createContext, useContext, useEffect, useMemo, useState } from 'react';

import { DEFAULT_ROLE, resolveRole } from '../constants/roles';
import {
  buildSessionFromAuthResponse,
  loginWithPassword,
  registerDonorAccount,
} from '../services/auth.service';
import {
  clearAccessToken,
  registerUnauthorizedHandler,
  setAccessToken,
} from '../services/http/client';
import {
  clearSessionSnapshot,
  loadSessionSnapshot,
  saveSessionSnapshot,
} from '../services/http/sessionStorage';

const AppSessionContext = createContext(null);

const initialSession = {
  booting: true,
  isAuthenticated: false,
  role: DEFAULT_ROLE,
  selectedPortal: DEFAULT_ROLE,
  displayName: 'Care Partner',
  roles: [],
  token: '',
  email: '',
  username: '',
  userId: null,
  profileImageUrl: '',
  department: '',
  designation: '',
};

export function AppSessionProvider({ children }) {
  const [session, setSession] = useState(initialSession);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState('');

  useEffect(() => {
    registerUnauthorizedHandler(() => {
      clearAccessToken();
      clearSessionSnapshot().catch(() => {});
      setSession((current) => ({
        ...initialSession,
        booting: false,
        selectedPortal: current.selectedPortal || DEFAULT_ROLE,
      }));
    });

    async function restoreSession() {
      try {
        const stored = await loadSessionSnapshot();

        if (stored?.token) {
          setAccessToken(stored.token);
          setSession({
            ...initialSession,
            ...stored,
            booting: false,
            isAuthenticated: true,
            role: resolveRole(stored.role),
            selectedPortal: resolveRole(stored.selectedPortal || stored.role),
          });
          return;
        }
      } catch {
        await clearSessionSnapshot().catch(() => {});
      }

      setSession((current) => ({ ...current, booting: false }));
    }

    restoreSession();

    return () => registerUnauthorizedHandler(null);
  }, []);

  const value = useMemo(
    () => ({
      session,
      authBusy,
      authError,
      clearAuthError() {
        setAuthError('');
      },
      setSelectedPortal(role) {
        const nextRole = resolveRole(role);
        setSession((current) => ({
          ...current,
          selectedPortal: nextRole,
        }));
      },
      async signIn({ role = DEFAULT_ROLE, usernameOrEmail, password } = {}) {
        const nextRole = resolveRole(role);
        setAuthBusy(true);
        setAuthError('');

        try {
          const response = await loginWithPassword({ usernameOrEmail, password });
          const nextSession = buildSessionFromAuthResponse(response, nextRole);

          setAccessToken(nextSession.token);
          await saveSessionSnapshot({
            ...nextSession,
            selectedPortal: nextSession.role,
          });

          setSession({
            ...initialSession,
            ...nextSession,
            booting: false,
            isAuthenticated: true,
            selectedPortal: nextSession.role,
          });

          return nextSession;
        } catch (error) {
          setAuthError(error.message || 'Unable to sign in.');
          throw error;
        } finally {
          setAuthBusy(false);
        }
      },
      async register(payload = {}) {
        setAuthBusy(true);
        setAuthError('');

        try {
          const response = await registerDonorAccount(payload);
          const nextSession = buildSessionFromAuthResponse(response, DEFAULT_ROLE);

          setAccessToken(nextSession.token);
          await saveSessionSnapshot({
            ...nextSession,
            selectedPortal: nextSession.role,
          });

          setSession({
            ...initialSession,
            ...nextSession,
            booting: false,
            isAuthenticated: true,
            selectedPortal: nextSession.role,
          });

          return nextSession;
        } catch (error) {
          setAuthError(error.message || 'Unable to create account.');
          throw error;
        } finally {
          setAuthBusy(false);
        }
      },
      async signOut() {
        clearAccessToken();
        await clearSessionSnapshot().catch(() => {});
        setSession((current) => ({
          ...initialSession,
          booting: false,
          selectedPortal: current.selectedPortal || DEFAULT_ROLE,
        }));
      },
    }),
    [authBusy, authError, session],
  );

  return <AppSessionContext.Provider value={value}>{children}</AppSessionContext.Provider>;
}

export function useAppSession() {
  const context = useContext(AppSessionContext);

  if (!context) {
    throw new Error('useAppSession must be used within AppSessionProvider');
  }

  return context;
}
