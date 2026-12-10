// contexts/AuthContext.jsx

import {
    createContext,
    useContext,
    useState,
    useRef,
} from 'react';

// Services d'authentification
import {
    loginApi,
    signUpApi,
    logoutApi,
} from '../services/auth.api';

// Services de gestion des profils
import {
    fetchProfiles,
    createProfileApi,
    ensureDefaultProfile,
} from '../services/profiles.api';

// Gestion des erreurs API
import {
    isUnauthorizedError,
} from '../services/apiClient';

// ==========================================
// 1. CRÉATION DU CONTEXTE
// ==========================================

const AuthContext = createContext(null);

// ==========================================
// 2. FONCTIONS UTILITAIRES
// ==========================================

function sameId(firstId, secondId) {
    return (
        firstId != null &&
        secondId != null &&
        String(firstId) === String(secondId)
    );
}

function getErrorMessage(error, fallback) {
    return (
        typeof error?.message === 'string' &&
        error.message.trim()
    )
        ? error.message
        : fallback;
}

function normalizeProfileRole(profile, user) {
    if (!profile) {
        return null;
    }

    return {
        ...profile,

        // Le rôle appartient au compte utilisateur.
        // Cette propriété conserve la compatibilité
        // avec les écrans existants.
        role: String(
            user?.role ?? 'CLIENT'
        ).toLowerCase(),
    };
}

function cancelledResult() {
    return {
        success: false,
        message: 'Cette opération a été annulée.',
    };
}

// ==========================================
// 3. PROVIDER D'AUTHENTIFICATION
// ==========================================

export function AuthProvider({ children }) {

    // ======================================
    // ÉTATS PRINCIPAUX
    // ======================================

    const [user, setUser] = useState(null);

    const [token, setToken] = useState(null);

    const [profile, setProfile] = useState(null);

    const [profiles, setProfiles] = useState([]);

    // ======================================
    // ÉTATS DE CHARGEMENT
    // ======================================

    const [isLoading, setIsLoading] =
        useState(false);

    const [profilesLoading, setProfilesLoading] =
        useState(false);

    const [isCreatingProfile, setIsCreatingProfile] =
        useState(false);

    // ======================================
    // ÉTATS D'ERREUR
    // ======================================

    const [authError, setAuthError] =
        useState(null);

    const [profilesError, setProfilesError] =
        useState(null);

    // ======================================
    // RÉFÉRENCES DE PROTECTION
    // ======================================

    // Session actuellement active.
    const sessionRef = useRef(null);

    // Identifiant de génération de session.
    // Change lors d'une déconnexion.
    const generationRef = useRef(0);

    // Verrou pour la connexion et l'inscription.
    const authLockRef = useRef(null);

    // Verrou pour les opérations sur les profils.
    const profileLockRef = useRef(null);

    // ======================================
    // 4. VÉRIFICATION DE LA SESSION
    // ======================================

    const isAuthenticated =
        user !== null &&
        typeof token === 'string' &&
        token.length > 0;

    function isCurrentSession(session) {
        return (
            session != null &&
            sessionRef.current === session
        );
    }

    // ======================================
    // 5. RÉINITIALISATION DE LA SESSION
    // ======================================

    const clearSession = () => {

        // Invalider les anciennes requêtes.
        generationRef.current += 1;

        sessionRef.current = null;

        authLockRef.current = null;

        profileLockRef.current = null;

        // Supprimer les informations locales.
        setUser(null);

        setToken(null);

        setProfile(null);

        setProfiles([]);

        // Réinitialiser les chargements.
        setIsLoading(false);

        setProfilesLoading(false);

        setIsCreatingProfile(false);

        // Réinitialiser les erreurs.
        setAuthError(null);

        setProfilesError(null);
    };

    // ======================================
    // 6. SESSION EXPIRÉE
    // ======================================

    const handleSessionExpired = (
        expectedToken
    ) => {

        const currentSession =
            sessionRef.current;

        if (!currentSession) {
            return false;
        }

        // Une ancienne requête ne doit pas
        // déconnecter un nouvel utilisateur.
        if (
            expectedToken &&
            currentSession.token !== expectedToken
        ) {
            return false;
        }

        clearSession();

        setAuthError(
            'Votre session a expiré. Veuillez vous reconnecter.'
        );

        return true;
    };

    // ======================================
    // 7. AUTHENTIFICATION COMMUNE
    // ======================================

    const authenticate = async (
        authenticationRequest
    ) => {

        // Empêcher plusieurs authentifications
        // simultanées.
        if (authLockRef.current) {
            return {
                success: false,
                message:
                    'Une authentification est déjà en cours.',
            };
        }

        if (sessionRef.current) {
            return {
                success: false,
                message:
                    'Un utilisateur est déjà connecté.',
            };
        }

        const operation = Symbol('authentication');

        const generation =
            generationRef.current;

        authLockRef.current = operation;

        setIsLoading(true);

        setAuthError(null);

        setProfilesError(null);

        const isCurrentOperation = () =>
            generationRef.current === generation &&
            authLockRef.current === operation;

        try {

            // Connexion ou inscription.
            const authData =
                await authenticationRequest();

            if (!isCurrentOperation()) {
                return cancelledResult();
            }

            const loggedUser = authData.user;

            const authToken = authData.token;

            // Récupérer les profils.
            // Créer un profil principal uniquement
            // si aucun profil n'existe.
            setProfilesLoading(true);

            const loadedProfiles =
                await ensureDefaultProfile({
                    token: authToken,
                    displayName:
                        loggedUser.displayName,
                });

            if (!isCurrentOperation()) {
                return cancelledResult();
            }

            const normalizedProfiles =
                loadedProfiles.map(
                    (item) =>
                        normalizeProfileRole(
                            item,
                            loggedUser
                        )
                );

            // Activer la session uniquement
            // lorsque l'authentification et la
            // récupération des profils ont réussi.
            sessionRef.current = {
                user: loggedUser,
                token: authToken,
            };

            setUser(loggedUser);

            setToken(authToken);

            setProfiles(normalizedProfiles);

            // L'utilisateur doit sélectionner
            // son profil manuellement.
            setProfile(null);

            return {
                success: true,
                user: loggedUser,
                profiles: normalizedProfiles,
            };

        } catch (error) {

            if (!isCurrentOperation()) {
                return cancelledResult();
            }

            const message = getErrorMessage(
                error,
                'Impossible de vous authentifier.'
            );

            setAuthError(message);

            return {
                success: false,
                message,
                code: error?.code,
            };

        } finally {

            // Une ancienne requête ne doit pas
            // modifier les états d'une autre session.
            if (isCurrentOperation()) {

                authLockRef.current = null;

                setIsLoading(false);

                setProfilesLoading(false);
            }
        }
    };

    // ======================================
    // 8. CONNEXION
    // ======================================

    const login = async (email, password) => {

        return authenticate(() =>
            loginApi({
                email,
                password,
            })
        );
    };

    // ======================================
    // 9. INSCRIPTION
    // ======================================

    const signUp = async (
        email,
        password,
        displayName
    ) => {

        return authenticate(() =>
            signUpApi({
                email,
                password,
                displayName,
            })
        );
    };

    // ======================================
    // 10. ACTUALISER LES PROFILS
    // ======================================

    const refreshProfiles = async () => {

        const session = sessionRef.current;

        if (!session) {
            return {
                success: false,
                message: 'Vous devez être connecté.',
            };
        }

        if (profileLockRef.current) {
            return {
                success: false,
                message:
                    'Une opération sur les profils est déjà en cours.',
            };
        }

        const operation = Symbol('refreshProfiles');

        profileLockRef.current = operation;

        setProfilesLoading(true);

        setProfilesError(null);

        try {

            const loadedProfiles =
                await fetchProfiles({
                    token: session.token,
                });

            if (!isCurrentSession(session)) {
                return cancelledResult();
            }

            const normalizedProfiles =
                loadedProfiles.map(
                    (item) =>
                        normalizeProfileRole(
                            item,
                            session.user
                        )
                );

            setProfiles(normalizedProfiles);

            // Vérifier que le profil actif existe
            // toujours dans la liste du serveur.
            setProfile((previousProfile) => {

                if (!previousProfile) {
                    return null;
                }

                return (
                    normalizedProfiles.find(
                        (item) =>
                            sameId(
                                item.id,
                                previousProfile.id
                            )
                    ) ?? null
                );
            });

            return {
                success: true,
                profiles: normalizedProfiles,
            };

        } catch (error) {

            if (!isCurrentSession(session)) {
                return cancelledResult();
            }

            const message = getErrorMessage(
                error,
                'Impossible de récupérer les profils.'
            );

            if (isUnauthorizedError(error)) {

                handleSessionExpired(
                    session.token
                );

            } else {

                setProfilesError(message);
            }

            return {
                success: false,
                message,
                code: error?.code,
            };

        } finally {

            if (
                isCurrentSession(session) &&
                profileLockRef.current === operation
            ) {
                profileLockRef.current = null;

                setProfilesLoading(false);
            }
        }
    };

    // ======================================
    // 11. CRÉER UN NOUVEAU PROFIL
    // ======================================

    const createNewProfile = async (
        name,
        avatarUri = null
    ) => {

        const session = sessionRef.current;

        if (!session) {
            return {
                success: false,
                message: 'Vous devez être connecté.',
            };
        }

        if (profileLockRef.current) {
            return {
                success: false,
                message:
                    'Une opération sur les profils est déjà en cours.',
            };
        }

        const operation = Symbol('createProfile');

        profileLockRef.current = operation;

        setIsCreatingProfile(true);

        setProfilesError(null);

        try {

            const createdProfile =
                await createProfileApi({
                    token: session.token,
                    name,
                    avatarUri,
                });

            if (!isCurrentSession(session)) {
                return cancelledResult();
            }

            const normalizedProfile =
                normalizeProfileRole(
                    createdProfile,
                    session.user
                );

            setProfiles((previousProfiles) => {

                const alreadyExists =
                    previousProfiles.some(
                        (item) =>
                            sameId(
                                item.id,
                                normalizedProfile.id
                            )
                    );

                if (alreadyExists) {
                    return previousProfiles.map(
                        (item) =>
                            sameId(
                                item.id,
                                normalizedProfile.id
                            )
                                ? normalizedProfile
                                : item
                    );
                }

                return [
                    ...previousProfiles,
                    normalizedProfile,
                ];
            });

            return {
                success: true,
                profile: normalizedProfile,
            };

        } catch (error) {

            if (!isCurrentSession(session)) {
                return cancelledResult();
            }

            const message = getErrorMessage(
                error,
                'Impossible de créer le profil.'
            );

            if (isUnauthorizedError(error)) {

                handleSessionExpired(
                    session.token
                );

            } else {

                setProfilesError(message);
            }

            return {
                success: false,
                message,
                code: error?.code,
            };

        } finally {

            if (
                isCurrentSession(session) &&
                profileLockRef.current === operation
            ) {

                profileLockRef.current = null;

                setIsCreatingProfile(false);
            }
        }
    };

    // ======================================
    // 12. SÉLECTIONNER UN PROFIL
    // ======================================

    const selectProfile = (selectedProfile) => {

        const session = sessionRef.current;

        if (!session) {
            return {
                success: false,
                message: 'Vous devez être connecté.',
            };
        }

        const selectedId =
            typeof selectedProfile === 'object'
                ? selectedProfile?.id
                : selectedProfile;

        // Utiliser le profil provenant de la liste
        // des profils autorisés, et non directement
        // l'objet transmis par l'écran.
        const authorizedProfile =
            profiles.find(
                (item) =>
                    sameId(item.id, selectedId)
            );

        if (!authorizedProfile) {

            const message =
                'Ce profil n’est pas autorisé.';

            setProfilesError(message);

            return {
                success: false,
                message,
            };
        }

        setProfilesError(null);

        setProfile(authorizedProfile);

        return {
            success: true,
            profile: authorizedProfile,
        };
    };

    // ======================================
    // 13. CHANGER DE PROFIL
    // ======================================

    const switchProfile = () => {

        if (!sessionRef.current) {
            return {
                success: false,
                message: 'Vous devez être connecté.',
            };
        }

        // Stack.Protected redirigera automatiquement
        // vers l'écran de sélection des profils.
        setProfile(null);

        setProfilesError(null);

        return {
            success: true,
        };
    };

    // ======================================
    // 14. DÉCONNEXION
    // ======================================

    const logout = async () => {

        const previousToken =
            sessionRef.current?.token;

        // Toujours déconnecter localement,
        // même lorsque le téléphone est hors ligne.
        clearSession();

        if (!previousToken) {
            return {
                success: true,
                serverNotified: false,
            };
        }

        try {

            await logoutApi({
                token: previousToken,
            });

            return {
                success: true,
                serverNotified: true,
            };

        } catch (error) {

            // L'utilisateur reste déconnecté
            // même si le serveur est inaccessible.
            return {
                success: true,
                serverNotified: false,
                message:
                    'Déconnexion locale effectuée.',
            };
        }
    };

    // ======================================
    // 15. EFFACER LES ERREURS
    // ======================================

    const clearAuthError = () => {
        setAuthError(null);
    };

    const clearProfilesError = () => {
        setProfilesError(null);
    };

    // ======================================
    // 16. VALEURS EXPOSÉES PAR LE CONTEXTE
    // ======================================

    return (
        <AuthContext.Provider
            value={{

                // Informations utilisateur
                user,
                token,

                // Informations profils
                profile,
                profiles,

                // Authentification
                isAuthenticated,

                // Chargements
                isLoading,
                profilesLoading,
                isCreatingProfile,

                // Erreurs
                authError,
                profilesError,

                // Actions d'authentification
                login,
                signUp,
                logout,

                // Actions sur les profils
                selectProfile,
                switchProfile,
                createNewProfile,
                refreshProfiles,

                // Gestion des sessions
                handleSessionExpired,

                // Gestion des erreurs
                clearAuthError,
                clearProfilesError,
            }}
        >
            {children}
        </AuthContext.Provider>
    );
}

// ==========================================
// 17. HOOK PERSONNALISÉ
// ==========================================

export function useAuth() {

    const context = useContext(AuthContext);

    if (!context) {
        throw new Error(
            'useAuth doit être utilisé dans AuthProvider.'
        );
    }

    return context;
}