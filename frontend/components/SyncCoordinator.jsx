
import {
  useCallback,
  useEffect,
  useRef,
} from 'react';

import { AppState } from 'react-native';

import { useAuth } from '../contexts/AuthContext';
import { useLibrary } from '../contexts/LibraryContext';

import {
  synchroniserBibliotheque,
  estSynchronisationSuspendue,
} from '../services/syncEngine';

// Synchronisation automatique toutes les 30 secondes.
const INTERVALLE_SYNC = 30000;

export default function SyncCoordinator() {

  // ==========================================
  // 1. CONTEXTES
  // ==========================================

  const {
    token,
    profile,
    handleSessionExpired,
    isDeletingAccount = false,
  } = useAuth();

  const {
    refreshLibrary,
    pendingOperations,
  } = useLibrary();

  const profileId = profile?.id ?? null;

  const enCours = useRef(false);

  // ==========================================
  // 2. LANCER UNE SYNCHRONISATION
  // ==========================================

  const lancerSync = useCallback(async () => {

    // Vérifier qu'une synchronisation est autorisée.
    if (
      !token ||
      !profileId ||
      enCours.current ||
      isDeletingAccount ||
      estSynchronisationSuspendue(profileId)
    ) {
      return;
    }

    enCours.current = true;

    try {
      const resultat = await synchroniserBibliotheque({
        token,
        profileId,
      });

      // Ignorer les résultats si la synchronisation
      // a été suspendue pendant la suppression.
      if (
        resultat.suspended ||
        estSynchronisationSuspendue(profileId)
      ) {
        return;
      }

      // Actualiser les données de l'interface.
      if (resultat.success) {
        await refreshLibrary();

      } else if (
        resultat.status === 401 ||
        /HTTP 401|non authentifi|jeton invalide/i.test(
          resultat.message ?? ''
        )
      ) {
        // Déconnecter uniquement la session concernée.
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
    isDeletingAccount,
    refreshLibrary,
    handleSessionExpired,
  ]);

  // ==========================================
  // 3. SYNCHRONISATION AUTOMATIQUE
  // ==========================================

  useEffect(() => {

    // Ne pas démarrer de synchronisation
    // pendant la suppression du compte.
    if (
      !token ||
      !profileId ||
      isDeletingAccount
    ) {
      return;
    }

    // Première synchronisation après connexion.
    const initial = setTimeout(() => {
      void lancerSync();
    }, 1500);

    // Synchronisation périodique.
    const interval = setInterval(() => {
      void lancerSync();
    }, INTERVALLE_SYNC);

    // Synchroniser lorsque l'application
    // revient au premier plan.
    const abonnement = AppState.addEventListener(
      'change',
      (etat) => {
        if (etat === 'active') {
          void lancerSync();
        }
      }
    );

    // Nettoyer les événements et les timers.
    return () => {
      clearTimeout(initial);
      clearInterval(interval);
      abonnement.remove();
    };

  }, [
    token,
    profileId,
    isDeletingAccount,
    lancerSync,
  ]);

  // ==========================================
  // 4. SYNCHRONISER LES OPERATIONS EN ATTENTE
  // ==========================================

  useEffect(() => {

    if (
      !token ||
      !profileId ||
      !pendingOperations ||
      isDeletingAccount
    ) {
      return;
    }

    // Attendre deux secondes avant de synchroniser
    // les nouvelles modifications locales.
    const timeout = setTimeout(() => {
      void lancerSync();
    }, 2000);

    return () => clearTimeout(timeout);

  }, [
    token,
    profileId,
    pendingOperations,
    isDeletingAccount,
    lancerSync,
  ]);

  // Ce composant ne possède pas d'interface visuelle.
  return null;
}
