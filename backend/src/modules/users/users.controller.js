
import * as usersService from './users.service.js';

// ==========================================
// 1. RÉCUPÉRER LES UTILISATEURS
// ==========================================

export async function getUsers(req, res, next) {
  try {
    res.json(await usersService.listUsers());
  } catch (error) {
    next(error);
  }
}

// ==========================================
// 2. MODIFIER UN UTILISATEUR
// ==========================================

export async function updateUser(req, res, next) {
  try {
    const id = Number(req.params.id);
    const name = req.body?.displayName;

    if (
      !Number.isSafeInteger(id) ||
      id <= 0 ||
      typeof name !== 'string' ||
      !name.trim() ||
      name.trim().length > 100
    ) {
      return res.status(400).json({
        erreur: 'Données invalides',
      });
    }

    // Seul un administrateur ou le propriétaire
    // du compte peut modifier son nom.
    if (
      String(req.user.role).toUpperCase() !== 'ADMIN' &&
      Number(req.user.id) !== id
    ) {
      return res.status(403).json({
        erreur: 'Accès refusé',
      });
    }

    const ok = await usersService.updateUser(
      id,
      name.trim()
    );

    if (!ok) {
      return res.status(404).json({
        erreur: 'Utilisateur non trouvé',
      });
    }

    return res.json({
      message: 'Mis à jour avec succès !',
    });

  } catch (error) {
    next(error);
  }
}

// ==========================================
// 3. SUPPRIMER SON PROPRE COMPTE
// ==========================================

export async function deleteAccount(req, res, next) {
  try {
    // Utiliser exclusivement l'identifiant
    // provenant du JWT authentifié.
    const userId = Number(req.user?.id);

    if (
      !Number.isSafeInteger(userId) ||
      userId <= 0
    ) {
      return res.status(401).json({
        erreur: 'Non authentifié',
      });
    }

    // Protéger le compte administrateur.
    if (
      String(req.user?.role).toUpperCase() === 'ADMIN'
    ) {
      return res.status(403).json({
        erreur: 'Le compte administrateur ne peut pas être supprimé.',
      });
    }

    const password = req.body?.password;

    // Vérifier que le mot de passe est fourni.
    if (
      typeof password !== 'string' ||
      password.length === 0
    ) {
      return res.status(400).json({
        erreur: 'Le mot de passe est obligatoire.',
      });
    }

    // Appeler le service de suppression.
    const result = await usersService.deleteAccount(
      userId,
      password
    );

    // Traiter les différents résultats.
    if (!result.success) {
      switch (result.reason) {

        case 'INVALID_PASSWORD':
          return res.status(403).json({
            erreur: 'Mot de passe incorrect.',
            code: 'INVALID_PASSWORD',
          });

        case 'ADMIN_PROTECTED':
          return res.status(403).json({
            erreur: 'Le compte administrateur ne peut pas être supprimé.',
            code: 'ADMIN_PROTECTED',
          });

        case 'INVALID_USER':
        case 'NOT_FOUND':
          return res.status(401).json({
            erreur: 'Compte introuvable ou session invalide.',
            code: 'ACCOUNT_NOT_FOUND',
          });

        default:
          throw new Error(
            'Résultat de suppression inattendu.'
          );
      }
    }

    // Retourner les identifiants nécessaires
    // au nettoyage des données SQLite.
    return res.status(200).json({
      success: true,
      message: 'Votre compte a été supprimé définitivement.',
      deletedUserId: result.deletedUserId,
      deletedProfileIds: result.deletedProfileIds,
    });

  } catch (error) {
    next(error);
  }
}
