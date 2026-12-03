import React, { createContext, useContext, useState } from 'react';
import {
  setActiveProfileId as setApiProfileId,
  setAuthSession as setApiSession,
} from '../services/api';
import {
  createProfileRequest,
  getProfilesRequest,
  loginRequest,
  signUpRequest,
} from '../services/backend.service';

const SessionContext = createContext(undefined);

export function SessionProvider({ children }) {
  const [token, setToken] = useState(null);
  const [profiles, setProfiles] = useState([]);
  const [activeProfile, setActiveProfile] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  async function loadUserProfiles(jwt) {
    setApiSession(jwt, null);
    const list = await getProfilesRequest();
    setProfiles(list);
    if (list.length > 0) {
      setActiveProfile(list[0]);
      setApiSession(jwt, list[0].id);
    } else {
      setActiveProfile(null);
    }
  }

  async function login(email, password) {
    setIsLoading(true);
    setError(null);
    try {
      const res = await loginRequest(email, password);
      setToken(res.token);
      await loadUserProfiles(res.token);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erreur de connexion';
      setError(msg);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }

  async function signUp(email, password, displayName) {
    setIsLoading(true);
    setError(null);
    try {
      const res = await signUpRequest(email, password, displayName);
      if (res.token) {
        setToken(res.token);
        await loadUserProfiles(res.token);
      } else {
        await login(email, password);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Erreur d'inscription";
      setError(msg);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }

  function selectProfile(profile) {
    setActiveProfile(profile);
    setApiProfileId(profile.id);
  }

  async function createAndSelectProfile(name) {
    setIsLoading(true);
    setError(null);
    try {
      const created = await createProfileRequest(name);
      setProfiles((prev) => [...prev, created]);
      setActiveProfile(created);
      setApiProfileId(created.id);
      return created;
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Erreur création du profil';
      setError(msg);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }

  function logout() {
    setToken(null);
    setProfiles([]);
    setActiveProfile(null);
    setApiSession(null, null);
  }

  return (
    <SessionContext.Provider
      value={{
        token,
        activeProfile,
        profiles,
        isLoading,
        error,
        login,
        signUp,
        selectProfile,
        createAndSelectProfile,
        logout,
      }}
    >
      {children}
    </SessionContext.Provider>
  );
}

export function useSession() {
  const ctx = useContext(SessionContext);
  if (!ctx) {
    throw new Error('useSession doit être utilisé dans un SessionProvider');
  }
  return ctx;
}