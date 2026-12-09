import pool from '../config/database.js';

/**
 * Vérifie que le profil utilisé appartient
 * à l'utilisateur actuellement authentifié.
 */
export async function requireProfile(req, res, next) {
    try {
        // 1. Vérifier l'utilisateur authentifié.
        const userId = Number(req.user?.id);

        if (!Number.isSafeInteger(userId) || userId <= 0) {
            return res.status(401).json({
                erreur: 'Non authentifié',
            });
        }

        // 2. Récupérer le profil transmis par le frontend.
        const rawProfileId = req.headers['x-profile-id'];

        let profileId;

        // 3. Si aucun profil n'est fourni,
        // rechercher uniquement un profil du compte connecté.
        if (rawProfileId === undefined) {
            const [rows] = await pool.query(
                `SELECT id
                 FROM profiles
                 WHERE user_id = ?
                 ORDER BY id ASC
                 LIMIT 1`,
                [userId]
            );

            // Aucun profil appartenant à cet utilisateur.
            if (rows.length === 0) {
                return res.status(400).json({
                    erreur: 'Aucun profil disponible pour cet utilisateur',
                });
            }

            profileId = Number(rows[0].id);

        } else {
            // 4. Valider le profil fourni.
            if (
                typeof rawProfileId !== 'string' ||
                !/^\d+$/.test(rawProfileId)
            ) {
                return res.status(400).json({
                    erreur: 'Identifiant de profil invalide',
                });
            }

            profileId = Number(rawProfileId);

            if (
                !Number.isSafeInteger(profileId) ||
                profileId <= 0
            ) {
                return res.status(400).json({
                    erreur: 'Identifiant de profil invalide',
                });
            }
        }

        // 5. Vérifier systématiquement que le profil
        // appartient à l'utilisateur connecté.
        const [rows] = await pool.query(
            `SELECT id
             FROM profiles
             WHERE id = ?
             AND user_id = ?`,
            [profileId, userId]
        );

        if (rows.length === 0) {
            return res.status(403).json({
                erreur: 'Profil non autorisé',
            });
        }

        // 6. Transmettre le profil validé au contrôleur.
        req.profileId = profileId;

        next();

    } catch (error) {
        next(error);
    }
}