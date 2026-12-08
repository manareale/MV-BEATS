import * as profilesService from '../services/profiles.service.js';

export async function getProfiles(req, res, next) {
  try { res.json(await profilesService.listProfiles(req.user.id)); } catch (e) { next(e); }
}

export async function createProfile(req, res, next) {
  try {
    const { name, avatarUri } = req.body ?? {};
    if (typeof name !== 'string' || !name.trim()) {
      return res.status(400).json({ erreur: 'Nom requis' });
    }
    const profile = await profilesService.createProfile(req.user.id, name.trim(), avatarUri);
    res.status(201).json(profile);
  } catch (e) { next(e); }
}