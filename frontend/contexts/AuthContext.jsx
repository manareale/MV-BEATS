import {
  createContext,
  useContext,
  useEffect,
  useState,
} from 'react';
import { Platform } from 'react-native';
import { setApiAuthContext, clearApiAuthContext } from '../services/songs.api';

const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3000';

const STORAGE_KEY = 'mv_beats_auth_session';

const AuthContext = createContext(null);

function readSavedSession() {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeSavedSession(session) {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return;
  try {
    if (session) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
    } else {
      window.localStorage.removeItem(STORAGE_KEY);
    }
  } catch {
    // ignore
  }
}

export function AuthProvider({ children }) {
  const saved = readSavedSession();

  const [user, setUser] = useState(saved?.user ?? null);
  const [token, setToken] = useState(saved?.token ?? null);
  const [profile, setProfile] = useState(saved?.profile ?? null);
  const [profiles, setProfiles] = useState(saved?.profiles ?? []);

  if (token) {
    setApiAuthContext({ token, profileId: profile?.id ?? null });
  } else {
    clearApiAuthContext();
  }

  useEffect(() => {
    if (token) {
      setApiAuthContext({ token, profileId: profile?.id ?? null });
      writeSavedSession({ user, token, profile, profiles });
    } else {
      clearApiAuthContext();
      writeSavedSession(null);
    }
  }, [user, token, profile, profiles]);

  const loadUserProfiles = async (authToken, loggedUser) => {
    const profRes = await fetch(`${API_BASE_URL}/profiles`, {
      headers: {
        Authorization: `Bearer ${authToken}`,
      },
    });

    if (!profRes.ok) {
      setProfiles([]);
      return [];
    }

    const profData = await profRes.json();
    const list = Array.isArray(profData) ? profData : [];

    if (list.length === 0) {
      const defaultName = loggedUser?.displayName || 'Profil principal';
      const createRes = await fetch(`${API_BASE_URL}/profiles`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ name: defaultName }),
      });

      if (createRes.ok) {
        const created = await createRes.json();
        setProfiles([created]);
        return [created];
      }
    }

    setProfiles(list);
    return list;
  };

  const login = async (email, password) => {
    try {
      const response = await fetch(`${API_BASE_URL}/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: email.trim(),
          password,
        }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        return {
          success: false,
          message: data?.erreur || 'Courriel ou mot de passe incorrect.',
        };
      }

      if (data.token) {
        setApiAuthContext({ token: data.token, profileId: null });
      }
      setToken(data.token ?? null);
      setUser(data.user ?? null);
      setProfile(null);

      if (data.token) {
        await loadUserProfiles(data.token, data.user);
      }

      return { success: true };
    } catch {
      return {
        success: false,
        message: 'Impossible de joindre le serveur.',
      };
    }
  };

  const signUp = async (email, password, displayName) => {
    try {
      const response = await fetch(`${API_BASE_URL}/auth/sign-up`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: email.trim(),
          password,
          displayName: displayName.trim(),
        }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        return {
          success: false,
          message: data?.erreur || 'Impossible de créer le compte.',
        };
      }

      if (data.token) {
        setApiAuthContext({ token: data.token, profileId: null });
      }
      setToken(data.token ?? null);
      setUser(data.user ?? null);
      setProfile(null);

      if (data.token) {
        await loadUserProfiles(data.token, data.user);
      }

      return { success: true };
    } catch {
      return {
        success: false,
        message: 'Impossible de joindre le serveur.',
      };
    }
  };

  const createNewProfile = async (name, avatarUri = null) => {
    if (!token) {
      return { success: false, message: 'Non authentifié.' };
    }

    try {
      const response = await fetch(`${API_BASE_URL}/profiles`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ name, avatarUri }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        return {
          success: false,
          message: data?.erreur || 'Impossible de créer le profil.',
        };
      }

      setProfiles((prev) => [...prev, data]);
      return { success: true, profile: data };
    } catch {
      return {
        success: false,
        message: 'Erreur réseau lors de la création du profil.',
      };
    }
  };

  const selectProfile = (selectedProfile) => {
    setProfile(selectedProfile);
  };

  const logout = () => {
    clearApiAuthContext();
    writeSavedSession(null);
    setUser(null);
    setToken(null);
    setProfile(null);
    setProfiles([]);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        profile,
        profiles,
        isAuthenticated: user !== null && token !== null,
        login,
        signUp,
        logout,
        selectProfile,
        createNewProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      'useAuth doit être utilisé dans AuthProvider'
    );
  }

  return context;
}