
// contexts/AuthContext.jsx

import {
    createContext,
    useContext,
    useState,
    useRef,
} from 'react';

import {
    loginApi,
    signUpApi,
    logoutApi,
} from '../services/auth.api';

import {
    fetchProfiles,
    createProfileApi,
    ensureDefaultProfile,
} from '../services/profiles.api';

import {
    isUnauthorizedError,
} from '../services/apiClient';

import {
    deleteAccount as deleteAccountApi,
} from '../services/users.api';

import {
    supprimerDonneesCompte,
} from '../db/localRepository';

import {
    suspendreSynchronisations,
    reprendreSynchronisations,
} from '../services/syncEngine';

// ==========================================
// 1. CREATION DU CONTEXTE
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

function deletionInProgressResult() {
    return {
        success: false,
        message: 'La suppression du compte est en cours.',
    };
}

// ==========================================
// 3. PROVIDER D'AUTHENTIFICATION
// ==========================================

export function AuthProvider({ children }) {

    // ======================================
    // ETATS PRINCIPAUX
    // ======================================

    const [user, setUser] = useState(null);

    const [token, setToken] = useState(null);

    const [profile, setProfile] = useState(null);

    const [profiles, setProfiles] = useState([]);

    // ======================================
    // ETATS DE CHARGEMENT
    // ======================================

    const [isLoading, setIsLoading] =
        useState(false);

    const [profilesLoading, setProfilesLoading] =
        useState(false);

    const [isCreatingProfile, setIsCreatingProfile] =
        useState(false);

    const [isDeletingAccount, setIsDeletingAccount] =
        useState(false);

    // ======================================
    // ETATS D'ERREUR
    // ======================================

    const [authError, setAuthError] =
        useState(null);

    const [profilesError, setProfilesError] =
        useState(null);

    // ======================================
    // REFERENCES ET VERROUS
    // ======================================

    const sessionRef = useRef(null);

    const generationRef = useRef(0);

    const authLockRef = useRef(null);

    const profileLockRef = useRef(null);

    const deleteAccountLockRef = useRef(false);

    const expiredDuringDeletionRef = useRef(false);

    const isAuthenticated = Boolean(
        user && token
    );

    // ======================================
    // 4. VERIFIER LA SESSION ACTUELLE
    // ======================================

    const isCurrentSession = (session) => {
        return (
            session != null &&
            sessionRef.current === session
        );
    };

    // ======================================
    // 5. EFFACER LA SESSION
    // ======================================

    const clearSession = () => {

        // Invalider les anciennes opérations.
        generationRef.current += 1;

        sessionRef.current = null;

        authLockRef.current = null;

        profileLockRef.current = null;

        // Effacer les informations utilisateur.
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
    // 6. GERER UNE SESSION EXPIREE
    // ======================================

    const handleSessionExpired = (
        expectedToken = null
    ) => {

        const session = sessionRef.current;

        if (!session) {
            return;
        }

        // Ne pas déconnecter une nouvelle session
        // à cause d'une ancienne requête.
        if (
            expectedToken &&
            session.token !== expectedToken
        ) {
            return;
        }

        // Reporter la gestion des erreurs 401
        // pendant la suppression du compte.
        if (deleteAccountLockRef.current) {

            expiredDuringDeletionRef.current = true;

            return;
        }

        clearSession();

        setAuthError(
            'Votre session a expiré. Veuillez vous reconnecter.'
        );
    };

    // ======================================
    // 7. AUTHENTIFIER UN UTILISATEUR
    // ======================================

    const authenticate = async (request) => {

        if (deleteAccountLockRef.current) {
            return deletionInProgressResult();
        }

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
                message: 'Vous êtes déjà connecté.',
            };
        }

        const operation = Symbol('authentication');

        const generation = ++generationRef.current;

        authLockRef.current = operation;

        setIsLoading(true);

        setAuthError(null);

        setProfilesError(null);

        const isCurrentOperation = () => (
            generationRef.current === generation &&
            authLockRef.current === operation
        );

        try {

            // Authentification auprès du backend.
            const result = await request();

            if (!isCurrentOperation()) {
                return cancelledResult();
            }

            const authenticatedUser = result?.user;

            const authenticatedToken = result?.token;

            if (
                !authenticatedUser?.id ||
                typeof authenticatedToken !== 'string' ||
                !authenticatedToken
            ) {
                throw new Error(
                    'Réponse d’authentification invalide.'
                );
            }

            setProfilesLoading(true);

            // Récupérer les profils ou créer
            // un profil par défaut si nécessaire.
            const availableProfiles =
                await ensureDefaultProfile({
                    token: authenticatedToken,
                    displayName:
                        authenticatedUser.displayName,
                });

            if (!isCurrentOperation()) {
                return cancelledResult();
            }

            if (!Array.isArray(availableProfiles)) {
                throw new Error(
                    'Liste des profils invalide.'
                );
            }

            const normalizedProfiles =
                availableProfiles.map(
                    (item) =>
                        normalizeProfileRole(
                            item,
                            authenticatedUser
                        )
                );

            const session = {
                user: authenticatedUser,
                token: authenticatedToken,
            };

            sessionRef.current = session;

            setUser(authenticatedUser);

            setToken(authenticatedToken);

            setProfiles(normalizedProfiles);

            // L'utilisateur doit sélectionner
            // manuellement son profil.
            setProfile(null);

            return {
                success: true,
                user: authenticatedUser,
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

        if (deleteAccountLockRef.current) {
            return deletionInProgressResult();
        }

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

            const availableProfiles =
                await fetchProfiles({
                    token: session.token,
                });

            if (!isCurrentSession(session)) {
                return cancelledResult();
            }

            const normalizedProfiles =
                availableProfiles.map(
                    (item) =>
                        normalizeProfileRole(
                            item,
                            session.user
                        )
                );

            setProfiles(normalizedProfiles);

            // Vérifier que le profil actif
            // existe toujours sur le serveur.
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

                handleSessionExpired(session.token);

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
    // 11. CREER UN NOUVEAU PROFIL
    // ======================================

    const createNewProfile = async (
        name,
        avatarUri = null
    ) => {

        if (deleteAccountLockRef.current) {
            return deletionInProgressResult();
        }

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

                handleSessionExpired(session.token);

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
    // 12. SELECTIONNER UN PROFIL
    // ======================================

    const selectProfile = (selectedProfile) => {

        if (deleteAccountLockRef.current) {
            return deletionInProgressResult();
        }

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

        // Vérifier que le profil appartient
        // réellement au compte connecté.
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

        if (deleteAccountLockRef.current) {
            return deletionInProgressResult();
        }

        if (!sessionRef.current) {
            return {
                success: false,
                message: 'Vous devez être connecté.',
            };
        }

        // Stack.Protected redirigera automatiquement
        // vers la sélection des profils.
        setProfile(null);

        setProfilesError(null);

        return {
            success: true,
        };
    };

    // ======================================
    // 14. SUPPRIMER SON PROPRE COMPTE
    // ======================================

    const deleteAccount = async (password) => {

        const session = sessionRef.current;

        // Vérifier la session.
        if (!session) {
            return {
                success: false,
                message: 'Vous devez être connecté.',
            };
        }

        // Protéger le compte administrateur.
        if (
            String(session.user.role).toUpperCase()
                !== 'CLIENT'
        ) {
            return {
                success: false,
                message:
                    'Ce compte ne peut pas être supprimé.',
            };
        }

        // Vérifier le mot de passe.
        if (
            typeof password !== 'string' ||
            password.length === 0
        ) {
            return {
                success: false,
                message:
                    'Le mot de passe est obligatoire.',
            };
        }

        // Eviter les opérations simultanées.
        if (
            deleteAccountLockRef.current ||
            profileLockRef.current ||
            authLockRef.current
        ) {
            return {
                success: false,
                message:
                    'Une opération est déjà en cours.',
            };
        }

        // Verrouiller les opérations.
        deleteAccountLockRef.current = true;

        expiredDuringDeletionRef.current = false;

        setIsDeletingAccount(true);

        setAuthError(null);

        // Récupérer les identifiants de tous
        // les profils actuellement connus.
        let profileIds = [
            ...new Set(
                [
                    ...profiles.map(
                        (item) => Number(item.id)
                    ),

                    Number(profile?.id),

                ].filter(
                    (id) =>
                        Number.isSafeInteger(id) &&
                        id > 0
                )
            ),
        ];

        let serverDeleted = false;

        let requestStarted = false;

        try {

            // ==================================
            // A. SUSPENDRE LA SYNCHRONISATION
            // ==================================

            await suspendreSynchronisations(
                profileIds
            );

            if (!isCurrentSession(session)) {
                return cancelledResult();
            }

            // ==================================
            // B. SUPPRIMER LE COMPTE MYSQL
            // ==================================

            requestStarted = true;

            const result = await deleteAccountApi(
                password,
                {
                    token: session.token,
                }
            );

            serverDeleted = true;

            // Ajouter les profils retournés
            // par le serveur.
            profileIds = [
                ...new Set([
                    ...profileIds,
                    ...result.deletedProfileIds,
                ]),
            ];

            // Vérifier que la réponse concerne
            // bien le compte authentifié.
            if (
                !sameId(
                    result.deletedUserId,
                    session.user.id
                )
            ) {
                throw new Error(
                    'Identifiant du compte supprimé incohérent.'
                );
            }

            // Suspendre également les profils
            // supplémentaires retournés par MySQL.
            await suspendreSynchronisations(
                profileIds
            );

            // ==================================
            // C. NETTOYER SQLITE
            // ==================================

            await supprimerDonneesCompte(
                profileIds
            );

            // ==================================
            // D. DECONNECTER L'UTILISATEUR
            // ==================================

            if (isCurrentSession(session)) {
                clearSession();
            }

            return {
                success: true,
                localCleanup: true,
                message:
                    'Votre compte a été supprimé définitivement.',
            };

        } catch (error) {

            // ==================================
            // E. ERREUR APRES SUPPRESSION MYSQL
            // ==================================

            if (serverDeleted) {

                if (isCurrentSession(session)) {
                    clearSession();
                }

                console.warn(
                    '[Auth] Nettoyage local incomplet :',
                    error.message
                );

                return {
                    success: true,
                    localCleanup: false,
                    message:
                        'Compte supprimé, mais le nettoyage local a échoué.',
                };
            }

            // ==================================
            // F. SESSION INVALIDE
            // ==================================

            if (
                isUnauthorizedError(error) ||
                expiredDuringDeletionRef.current
            ) {

                if (isCurrentSession(session)) {

                    clearSession();

                    setAuthError(
                        'Votre session n’est plus valide.'
                    );
                }

                return {
                    success: false,
                    uncertain: requestStarted,
                    message:
                        'Session invalide. Impossible de confirmer la suppression.',
                    code: error?.code,
                };
            }

            // ==================================
            // G. ERREUR RESEAU OU SERVEUR
            // ==================================

            const status = Number(error?.status);

            const uncertain =
                requestStarted &&
                (
                    !status ||
                    status >= 500
                );

            const message = uncertain
                ? 'Impossible de confirmer le résultat de la suppression. Vérifiez votre connexion avant de réessayer.'
                : getErrorMessage(
                    error,
                    'Impossible de supprimer le compte.'
                );

            return {
                success: false,
                uncertain,
                message,
                code: error?.code,
            };

        } finally {

            // Réactiver la synchronisation
            // si la suppression n'est pas confirmée.
            if (!serverDeleted) {

                reprendreSynchronisations(
                    profileIds
                );
            }

            expiredDuringDeletionRef.current = false;

            deleteAccountLockRef.current = false;

            setIsDeletingAccount(false);
        }
    };

    // ======================================
    // 15. DECONNEXION
    // ======================================

    const logout = async () => {

        if (deleteAccountLockRef.current) {
            return deletionInProgressResult();
        }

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

            // La déconnexion locale reste valide.
            return {
                success: true,
                serverNotified: false,
                message:
                    'Déconnexion locale effectuée.',
            };
        }
    };

    // ======================================
    // 16. EFFACER LES ERREURS
    // ======================================

    const clearAuthError = () => {

        setAuthError(null);
    };

    const clearProfilesError = () => {

        setProfilesError(null);
    };

    // ======================================
    // 17. VALEURS EXPOSEES PAR LE CONTEXTE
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
                isDeletingAccount,

                // Erreurs
                authError,
                profilesError,

                // Actions d'authentification
                login,
                signUp,
                logout,
                deleteAccount,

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
// 18. HOOK PERSONNALISE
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
