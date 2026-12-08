import * as usersService from '../services/users.service.js';

export async function getUsers(req, res, next) {
  try { res.json(await usersService.listUsers()); } catch (e) { next(e); }
}

export async function updateUser(req, res, next) {
  try {
    const id = Number(req.params.id);
    const name = req.body?.displayName;
    if (!id || typeof name !== 'string' || !name.trim()) {
      return res.status(400).json({ erreur: 'Données invalides' });
    }
    if (req.user.role !== 'ADMIN' && req.user.id !== id) {
      return res.status(403).json({ erreur: 'Accès refusé' });
    }
    const ok = await usersService.updateUser(id, name.trim());
    if (!ok) return res.status(404).json({ erreur: 'Non trouvé' });
    res.json({ message: 'Mis à jour avec succès !' });
  } catch (e) { next(e); }
}