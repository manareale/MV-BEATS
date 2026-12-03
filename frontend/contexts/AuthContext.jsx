import {
  createContext,
  useContext,
  useState,
} from 'react';
import {
  setActiveProfileId,
  setAuthSession,
} from '../services/api';
import {
  createProfileRequest,
  getProfilesRequest,
  loginRequest,
  logoutRequest,
  signUpRequest,
} from '../services/backend.service';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [profile, setProfile] = useState(null);
  const [profiles, setProfiles] = useState([]);

  const normalizedRole = (user?.role ?? 'client')
    .toString()
    .toLowerCase();
  const isAdmin = normalizedRole === 'admin';

  // Connexion via POST /auth/login
  const login = async (email, password) => {
    try {
      const normalizedEmail = email.trim().toLowerCase();
      const data = await loginRequest(normalizedEmail, password);

      const jwt = data?.token ?? null;
      if (!jwt) {
        return {
          success: false,
          message: 'Jeton manquant dans la réponse du serveur.',
        };
      }

      const activeUser = data?.user ?? {
        email: normalizedEmail,
        role: 'client',
      };

      setToken(jwt);
      setUser(activeUser);
      setProfile(null);
      setAuthSession(jwt, null);

      try {
        const userProfiles = await getProfilesRequest();
        const safeProfiles = Array.isArray(userProfiles) ? userProfiles : [];
        setProfiles(safeProfiles);
        if (safeProfiles.length > 0) {
          setProfile(safeProfiles[0]);
          setActiveProfileId(safeProfiles[0].id);
        }
      } catch {
        setProfiles([]);
      }

      return {
        success: true,
        user: activeUser,
      };
    } catch (err) {
      return {
        success: false,
        message:
          err instanceof Error
            ? err.message
            : 'Courriel ou mot de passe incorrect.',
      };
    }
  };

  // Inscription via POST /auth/sign-up puis connexion automatique
  const signUp = async (email, password, displayName) => {
    try {
      const normalizedEmail = email.trim().toLowerCase();
      const data = await signUpRequest(
        normalizedEmail,
        password,
        displayName?.trim() || normalizedEmail.split('@')[0]
      );

      if (data?.token) {
        const activeUser = data?.user ?? {
          email: normalizedEmail,
          displayName: displayName?.trim() || normalizedEmail.split('@')[0],
          role: 'client',
        };
        setToken(data.token);
        setUser(activeUser);
        setProfile(null);
        setProfiles([]);
        setAuthSession(data.token, null);
        return { success: true, user: activeUser };
      }

      return await login(normalizedEmail, password);
    } catch (err) {
      return {
        success: false,
        message:
          err instanceof Error
            ? err.message
            : 'Impossible de créer le compte.',
      };
    }
  };

  // Rafraîchir les profils depuis GET /profiles
  const refreshProfiles = async () => {
    const list = await getProfilesRequest();
    const safeList = Array.isArray(list) ? list : [];
    setProfiles(safeList);
    return safeList;
  };

  // Créer un profil via POST /profiles et le sélectionner
  const createProfile = async (name, avatarUri = null) => {
    const created = await createProfileRequest(name, avatarUri);
    setProfiles((prev) => [...prev, created]);
    selectProfile(created);
    return created;
  };

  // Sélectionner un profil actif
  const selectProfile = (selectedProfile) => {
    setProfile(selectedProfile);
    setActiveProfileId(selectedProfile?.id ?? null);
  };

  // Déconnexion via POST /auth/logout + reset local
  const logout = async () => {
    try {
      if (token) {
        await logoutRequest();
      }
    } catch {
      // Déconnexion locale maintenue même si la requête échoue
    } finally {
      setUser(null);
      setToken(null);
      setProfile(null);
      setProfiles([]);
      setAuthSession(null, null);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        profile,
        profiles,
        role: normalizedRole,
        isAdmin,
        isAuthenticated: user !== null && token !== null,
        login,
        signUp,
        logout,
        selectProfile,
        createProfile,
        refreshProfiles,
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