
import { useCallback, useEffect, useRef } from 'react';
import { AppState } from 'react-native';

import { useAuth } from '../contexts/AuthContext';
import { useLibrary } from '../contexts/LibraryContext';
import { synchroniserBibliotheque } from '../services/syncEngine';

const INTERVALLE_SYNC = 30000;

export default function SyncCoordinator() {
  const {
    token,
    profile,
    handleSessionExpired,
  } = useAuth();

  const {
    refreshLibrary,
    pendingOperations,
  } = useLibrary();

  const profileId = profile?.id ?? null;
  const enCours = useRef(false);

  const lancerSync = useCallback(async () => {
    if (!token || !profileId || enCours.current) {
      return;
    }

    enCours.current = true;

    try {
      const resultat = await synchroniserBibliotheque({
        token,
        profileId,
      });

      if (resultat.success) {
        await refreshLibrary();
      } else if (
        /HTTP 401|non authentifi|jeton invalide/i.test(
          resultat.message ?? ''
        )
      ) {
        handleSessionExpired?.(token);
      }
    } catch (error) {
      console.warn(
        'Synchronisation indisponible :',
        error.message
      );
    } finally {
      enCours.current = false;
    }
  }, [
    token,
    profileId,
    refreshLibrary,
    handleSessionExpired,
  ]);

  useEffect(() => {
    if (!token || !profileId) return;

    const initial = setTimeout(() => {
      void lancerSync();
    }, 1500);

    const interval = setInterval(() => {
      void lancerSync();
    }, INTERVALLE_SYNC);

    const abonnement = AppState.addEventListener(
      'change',
      (etat) => {
        if (etat === 'active') {
          void lancerSync();
        }
      }
    );

    return () => {
      clearTimeout(initial);
      clearInterval(interval);
      abonnement.remove();
    };
  }, [token, profileId, lancerSync]);

  useEffect(() => {
    if (
      !token ||
      !profileId ||
      !pendingOperations
    ) {
      return;
    }

    const timeout = setTimeout(() => {
      void lancerSync();
    }, 2000);

    return () => clearTimeout(timeout);
  }, [
    token,
    profileId,
    pendingOperations,
    lancerSync,
  ]);

  return null;
}
